import argparse
import asyncio
import base64
import json
import os
import random
import sys
from pathlib import Path

import httpx
from mutagen import File as MutagenFile

ROOT = Path(__file__).resolve().parent.parent
LANGS = ["id", "ko", "zh", "es", "ja"]
MODEL = "openai/tts-1-hd"
GATEWAY_URL = "https://ai-gateway.vercel.sh/v4/ai/speech-model"
VOICES = {"Sarah": "coral", "Eric": "ash"}


def load_env():
    p = ROOT / ".env"
    if p.exists():
        for line in p.read_text().splitlines():
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))


def seconds(path):
    try:
        f = MutagenFile(path)
        return round(float(f.info.length), 3)
    except Exception:
        return None


async def one(client, sem, task, voice_name, out_root, manifest, lock, stats):
    out = out_root / task["lang"] / f"{task['id']}.mp3"
    if out.exists() and out.stat().st_size > 0:
        return
    voice = VOICES[voice_name]
    body = {"text": task["text"], "voice": voice, "outputFormat": "mp3"}
    headers = {
        "Authorization": f"Bearer {os.environ['AI_GATEWAY_API_KEY']}",
        "ai-gateway-protocol-version": "0.0.1",
        "ai-speech-model-specification-version": "4",
        "ai-model-id": MODEL,
    }
    async with sem:
        for attempt in range(8):
            try:
                r = await client.post(GATEWAY_URL, headers=headers, json=body)
                if r.status_code == 429 or r.status_code >= 500:
                    raise httpx.TransportError(f"HTTP {r.status_code}")
                r.raise_for_status()
                break
            except (httpx.TransportError, httpx.TimeoutException) as e:
                if attempt == 7:
                    print(f"FAIL {task['id']}: {e}", file=sys.stderr, flush=True)
                    stats["fail"] += 1
                    return
                await asyncio.sleep(min(30, 2 ** attempt + random.random()))
    out.parent.mkdir(parents=True, exist_ok=True)
    tmp = out.with_suffix(".part")
    d = r.json()
    tmp.write_bytes(base64.b64decode(d["audio"]))
    cost = float(d.get("providerMetadata", {}).get("gateway", {}).get("cost") or 0)
    tmp.rename(out)
    secs = seconds(out)
    row = {"id": task["id"], "lang": task["lang"], "voice_id": voice, "voice_name": voice, "paired_elevenlabs_voice": voice_name, "model": MODEL, "via": "vercel-ai-gateway", "chars": len(task["text"]), "seconds": secs, "cost": cost}
    async with lock:
        with manifest.open("a", encoding="utf-8") as f:
            f.write(json.dumps(row, ensure_ascii=False) + "\n")
    stats["ok"] += 1
    stats["seconds"] += secs or 0
    stats["cost"] += cost


async def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--audio-root", default=str(ROOT / "audio"))
    ap.add_argument("--subset", default=str(ROOT / "tasks" / "subsets" / "human_subset_v1.json"))
    ap.add_argument("--concurrency", type=int, default=16)
    args = ap.parse_args()
    load_env()
    audio_root = Path(args.audio_root)
    out_root = audio_root / "tts-openai"
    out_root.mkdir(parents=True, exist_ok=True)
    manifest = out_root / "manifest.jsonl"
    el = {}
    for line in (audio_root / "tts" / "manifest.jsonl").read_text().splitlines():
        if line.strip():
            r = json.loads(line)
            el[r["id"]] = r["voice_name"]
    tasks = {}
    for lang in LANGS:
        for line in (ROOT / "tasks" / f"{lang}.jsonl").read_text(encoding="utf-8").splitlines():
            if line.strip():
                t = json.loads(line)
                tasks[t["id"]] = t
    subset = [i["id"] for i in json.loads(Path(args.subset).read_text())["items"]]
    rest = sorted(set(tasks) - set(subset))
    sem = asyncio.Semaphore(args.concurrency)
    lock = asyncio.Lock()
    stats = {"ok": 0, "fail": 0, "seconds": 0.0, "cost": 0.0}
    async with httpx.AsyncClient(timeout=httpx.Timeout(90.0, connect=20.0)) as client:
        for ids, flag in ((subset, ".subset-done"), (rest, ".all-done")):
            await asyncio.gather(*[one(client, sem, tasks[i], el[i], out_root, manifest, lock, stats) for i in ids])
            missing = [i for i in ids if not (out_root / tasks[i]["lang"] / f"{i}.mp3").exists()]
            print(f"{flag}: ok={stats['ok']} fail={stats['fail']} missing={len(missing)} seconds={stats['seconds']:.1f} cost=${stats['cost']:.4f}", file=sys.stderr, flush=True)
            if missing:
                sys.exit(f"missing {missing[:10]}")
            (out_root / flag).touch()


if __name__ == "__main__":
    asyncio.run(main())
