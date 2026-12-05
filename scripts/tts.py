import json
import os
import re
import sys
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
MODEL = os.environ.get("TTS_MODEL", "eleven_v4")
FORMAT = "mp3_22050_32"
LANGS = ["id", "ko", "zh", "es", "ja"]
VOICES = [
    ("EXAVITQu4vr4xnSDxMaL", "Sarah"),
    ("cjVigY5qzO86Huf0OWal", "Eric"),
]


def load_env():
    for line in (ROOT / ".env").read_text().splitlines():
        m = re.match(r"\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)", line)
        if m and m.group(1) not in os.environ:
            os.environ[m.group(1)] = m.group(2).strip().strip("'\"")


def api(path, body=None):
    req = urllib.request.Request(
        "https://api.elevenlabs.io" + path,
        data=json.dumps(body).encode() if body is not None else None,
        headers={"xi-api-key": os.environ["ELEVENLABS_API_KEY"], "Content-Type": "application/json"},
    )
    return urllib.request.urlopen(req, timeout=120)


def quota():
    d = json.load(api("/v1/user/subscription"))
    return d["character_limit"] - d["character_count"]


def load_tasks():
    tasks = []
    for lang in LANGS:
        for line in (ROOT / "tasks" / f"{lang}.jsonl").read_text().splitlines():
            if line.strip():
                tasks.append(json.loads(line))
    return tasks


def priority(t):
    n = int(t["id"].rsplit("-", 1)[1])
    return 0 if n <= 10 else 1


def synth(t):
    n = int(t["id"].rsplit("-", 1)[1])
    voice_id, voice_name = VOICES[n % 2]
    out = ROOT / "audio" / "tts" / t["lang"] / f"{t['id']}.mp3"
    out.parent.mkdir(parents=True, exist_ok=True)
    rec = {"id": t["id"], "lang": t["lang"], "voice_id": voice_id, "voice_name": voice_name, "model": MODEL, "chars": len(t["text"])}
    if out.exists() and out.stat().st_size > 1024:
        return rec
    body = {"text": t["text"], "model_id": MODEL}
    for attempt in range(8):
        try:
            data = api(f"/v1/text-to-speech/{voice_id}?output_format={FORMAT}", body).read()
            tmp = out.with_suffix(".tmp")
            tmp.write_bytes(data)
            tmp.rename(out)
            return rec
        except urllib.error.HTTPError as e:
            if e.code == 429 or e.code >= 500:
                time.sleep(min(60, 2 ** attempt))
                continue
            print("FAIL", t["id"], e.code, e.read()[:200], file=sys.stderr)
            return None
        except Exception as e:
            print("ERR", t["id"], repr(e), file=sys.stderr)
            time.sleep(min(60, 2 ** attempt))
    return None


def duration(path):
    return round(path.stat().st_size * 8 / 32000, 2)


def main():
    load_env()
    tasks = sorted(load_tasks(), key=priority)
    only = sys.argv[1] if len(sys.argv) > 1 else None
    if only == "first":
        tasks = [t for t in tasks if priority(t) == 0]
    pending = [t for t in tasks if not (ROOT / "audio" / "tts" / t["lang"] / f"{t['id']}.mp3").exists()]
    need = sum(len(t["text"]) for t in pending)
    left = quota()
    print(f"pending chars {need}, quota left {left}", flush=True)
    if need > left:
        sys.exit("not enough quota")
    manifest = ROOT / "audio" / "tts" / "manifest.jsonl"
    done = 0
    recs = {}
    with ThreadPoolExecutor(6) as ex:
        for rec in ex.map(synth, tasks):
            if rec:
                recs[rec["id"]] = rec
            done += 1
            if done % 50 == 0:
                print(done, len(tasks), flush=True)
    for r in recs.values():
        r["seconds"] = duration(ROOT / "audio" / "tts" / r["lang"] / f"{r['id']}.mp3")
    manifest.parent.mkdir(parents=True, exist_ok=True)
    existing = {}
    if manifest.exists():
        for line in manifest.read_text().splitlines():
            r = json.loads(line)
            existing[r["id"]] = r
    existing.update(recs)
    with manifest.open("w") as f:
        for r in sorted(existing.values(), key=lambda r: r["id"]):
            f.write(json.dumps(r, ensure_ascii=False) + "\n")
    print("failed", len(tasks) - len(recs), flush=True)


if __name__ == "__main__":
    main()
