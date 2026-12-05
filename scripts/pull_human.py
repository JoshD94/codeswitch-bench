#!/usr/bin/env python3
import array
import json
import math
import os
import re
import shutil
import subprocess
import sys
import urllib.parse
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
API = "https://vercel.com/api/blob/"
AUDIO_EXT = {"webm", "mp4", "ogg", "mp3", "wav"}
PREFER = ["webm", "ogg", "wav", "mp3", "mp4"]
MIN_BYTES = 15_000
MIN_SECONDS = 1.0
SILENT_DBFS = -55.0


def load_token():
    token = os.environ.get("BLOB_READ_WRITE_TOKEN")
    if token:
        return token
    for env in (ROOT / ".env", Path.home() / "Documents/projects/codeswitch-bench/.env"):
        if env.exists():
            for line in env.read_text().splitlines():
                if line.startswith("BLOB_READ_WRITE_TOKEN="):
                    return line.split("=", 1)[1].strip().strip('"')
    sys.exit("BLOB_READ_WRITE_TOKEN not set (env or .env)")


def request(url, token):
    r = subprocess.run(
        ["curl", "-sS", "--fail", "--retry", "3", "-H", f"Authorization: Bearer {token}", url],
        capture_output=True,
    )
    if r.returncode != 0:
        sys.exit(f"curl failed for {url}: {r.stderr.decode()}")
    return r.stdout


def list_blobs(token, prefix="human/"):
    cursor = None
    while True:
        q = {"prefix": prefix, "limit": "1000"}
        if cursor:
            q["cursor"] = cursor
        page = json.loads(request(API + "?" + urllib.parse.urlencode(q), token))
        yield from page["blobs"]
        cursor = page.get("cursor")
        if not page.get("hasMore"):
            return


def to_wav(src, dst):
    dst.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        ["ffmpeg", "-y", "-loglevel", "error", "-i", str(src), "-ar", "16000", "-ac", "1", "-c:a", "pcm_s16le", str(dst)],
        check=True,
    )


def wav_stats(path):
    with wave.open(str(path)) as w:
        frames = w.readframes(w.getnframes())
        rate = w.getframerate()
    a = array.array("h", frames)
    secs = len(a) / rate if rate else 0.0
    if not a:
        return secs, -120.0, -120.0
    rms = math.sqrt(sum(x * x for x in a) / len(a))
    peak = max(abs(x) for x in a)
    db = lambda v: 20 * math.log10(v / 32768) if v else -120.0
    return round(secs, 3), round(db(rms), 1), round(db(peak), 1)


def problem(size, stats):
    if size < MIN_BYTES:
        return f"too small ({size} B)"
    if stats is None:
        return None
    secs, rms, _ = stats
    if secs < MIN_SECONDS:
        return f"too short ({secs} s)"
    if rms < SILENT_DBFS:
        return f"silent ({rms} dBFS)"
    return None


def main():
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "audio" / "human"
    token = load_token()
    for tool in ("ffmpeg", "curl"):
        if not shutil.which(tool):
            sys.exit(f"{tool} not found on PATH")
    raw = out / "_raw"
    groups = {}
    for b in list_blobs(token):
        m = re.fullmatch(r"human/(\w+)/([a-z0-9-]+)/([\w-]+)\.(\w+)", b["pathname"])
        if not m:
            print(f"skip {b['pathname']}: not human/<lang>/<speaker>/<id>.<ext>")
            continue
        lang, speaker, task_id, ext = m.groups()
        name = f"{task_id}__{speaker}"
        if ext == "json":
            meta = out / lang / f"{name}.json"
            meta.parent.mkdir(parents=True, exist_ok=True)
            meta.write_bytes(request(b["url"], token))
            continue
        if ext in AUDIO_EXT:
            groups.setdefault((lang, speaker, task_id), []).append((ext, b))
    report = []
    for (lang, speaker, task_id), cands in sorted(groups.items()):
        name = f"{task_id}__{speaker}"
        wav = out / lang / f"{name}.wav"
        chosen = None
        notes = []
        for ext, b in sorted(cands, key=lambda c: PREFER.index(c[0])):
            if b["size"] < MIN_BYTES:
                notes.append(f"{ext}: {problem(b['size'], None)}")
                continue
            src = raw / lang / f"{name}.{ext}"
            if not (src.exists() and src.stat().st_size == b["size"]):
                src.parent.mkdir(parents=True, exist_ok=True)
                src.write_bytes(request(b["url"], token))
            tmp = wav.with_suffix(".tmp.wav")
            to_wav(src, tmp)
            stats = wav_stats(tmp)
            bad = problem(b["size"], stats)
            if bad:
                notes.append(f"{ext}: {bad}")
                tmp.unlink()
                continue
            if not (wav.exists() and wav.read_bytes() == tmp.read_bytes()):
                tmp.replace(wav)
            else:
                tmp.unlink()
            chosen = {"ext": ext, "bytes": b["size"], "seconds": stats[0], "rms_dbfs": stats[1], "peak_dbfs": stats[2], "url": b["url"]}
            break
        if chosen is None and wav.exists():
            wav.unlink()
        row = {"lang": lang, "speaker": speaker, "id": task_id, "ok": chosen is not None, "notes": notes, **(chosen or {})}
        report.append(row)
        status = f"{chosen['ext']} {chosen['seconds']} s {chosen['rms_dbfs']} dBFS" if chosen else "NO GOOD TAKE"
        print(f"{lang}/{speaker}/{task_id}: {status}" + (f" ({'; '.join(notes)})" if notes else ""))
    (out / "qa.json").write_text(json.dumps(report, indent=1, ensure_ascii=False))
    good = sum(r["ok"] for r in report)
    print(f"good {good}, rejected {len(report) - good}, report {out / 'qa.json'}")


if __name__ == "__main__":
    main()
