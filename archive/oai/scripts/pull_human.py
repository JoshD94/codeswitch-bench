#!/usr/bin/env python3
import json
import os
import re
import shutil
import subprocess
import sys
import urllib.parse
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
API = "https://vercel.com/api/blob/"
AUDIO_EXT = {"webm", "mp4", "ogg", "mp3", "wav"}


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


def main():
    out = Path(sys.argv[1]) if len(sys.argv) > 1 else ROOT / "audio" / "human"
    token = load_token()
    for tool in ("ffmpeg", "curl"):
        if not shutil.which(tool):
            sys.exit(f"{tool} not found on PATH")
    raw = out / "_raw"
    ok = skipped = 0
    for b in list_blobs(token):
        m = re.fullmatch(r"human/(\w+)/([a-z0-9-]+)/([\w-]+)\.(\w+)", b["pathname"])
        if not m:
            continue
        lang, speaker, task_id, ext = m.groups()
        name = f"{task_id}__{speaker}"
        if ext == "json":
            meta = out / lang / f"{name}.json"
            meta.parent.mkdir(parents=True, exist_ok=True)
            meta.write_bytes(request(b["url"], token))
            continue
        if ext not in AUDIO_EXT:
            continue
        wav = out / lang / f"{name}.wav"
        src = raw / lang / f"{name}.{ext}"
        if wav.exists() and src.exists() and src.stat().st_size == b["size"]:
            skipped += 1
            continue
        src.parent.mkdir(parents=True, exist_ok=True)
        src.write_bytes(request(b["url"], token))
        to_wav(src, wav)
        ok += 1
        print(f"{b['pathname']} -> {wav}")
    print(f"converted {ok}, unchanged {skipped}")


if __name__ == "__main__":
    main()
