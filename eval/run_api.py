import argparse
import asyncio
import base64
import json
import os
import random
import sys
import time
from pathlib import Path

import httpx
from mutagen import File as MutagenFile

ROOT = Path(__file__).resolve().parent.parent
TASKS = ROOT / "tasks"
AUDIO = ROOT / "audio"
RAW = ROOT / "results" / "raw"
LANGS = ["id", "ko", "zh", "es", "ja"]
AUDIO_EXTS = [".wav", ".webm", ".mp3", ".m4a", ".ogg"]
MEDIA_TYPES = {".mp3": "audio/mpeg", ".wav": "audio/wav", ".webm": "audio/webm", ".m4a": "audio/mp4", ".ogg": "audio/ogg"}
AZURE_LOCALES = {"en": "en-US", "id": "id-ID", "ko": "ko-KR", "zh": "zh-CN", "es": "es-MX", "ja": "ja-JP"}
GATEWAY_URL = "https://ai-gateway.vercel.sh/v4/ai/transcription-model"

GATEWAY_MODELS = {
    "gpt-transcribe": "openai/gpt-transcribe",
    "gpt-4o-transcribe": "openai/gpt-4o-transcribe",
    "gemini-3.5-transcribe": "google/gemini-3.5-transcribe",
    "assemblyai-stt-3.7": "assemblyai/stt-3.7",
    "mai-transcribe-2": "microsoft/mai-transcribe-2",
    "voxtral-mini-transcribe-3": "mistral/voxtral-mini-transcribe-3",
    "grok-stt": "spacexai/grok-stt",
}
HINT_IGNORED = {"gemini-3.5-transcribe"}
DIRECT_MODELS = ["elevenlabs-scribe-v3", "deepgram-nova-3"]
ALL_MODELS = list(GATEWAY_MODELS) + DIRECT_MODELS


class RetryableError(Exception):
    pass


def load_env():
    env_path = ROOT / ".env"
    if env_path.exists():
        for line in env_path.read_text().splitlines():
            line = line.strip()
            if line and not line.startswith("#") and "=" in line:
                k, v = line.split("=", 1)
                os.environ.setdefault(k.strip(), v.strip().strip('"').strip("'"))


def load_tasks():
    tasks = {}
    for lang in LANGS:
        for line in (TASKS / f"{lang}.jsonl").read_text(encoding="utf-8").splitlines():
            if line.strip():
                t = json.loads(line)
                tasks[t["id"]] = t
    return tasks


def find_audio(source, task):
    base = AUDIO / source / task["lang"]
    for ext in AUDIO_EXTS:
        for p in [base / f"{task['id']}{ext}", *sorted(base.glob(f"{task['id']}__*{ext}"))]:
            if p.exists() and p.stat().st_size > 0 and time.time() - p.stat().st_mtime > 20:
                return p
    return None


def audio_seconds(path):
    try:
        f = MutagenFile(path)
        if f is not None and f.info is not None and f.info.length:
            return round(float(f.info.length), 3)
    except Exception:
        pass
    return None


def hint_langs(task):
    lang = task["lang"]
    matrix = "en" if task["category"] in ("1a", "1b") else lang
    return ["en", lang], matrix


def gateway_options(slug, task):
    both, matrix = hint_langs(task)
    if slug == "gpt-transcribe":
        return {"openai": {"languages": both}}
    if slug == "gpt-4o-transcribe":
        return {"openai": {"language": matrix}}
    if slug == "assemblyai-stt-3.7":
        return {"assemblyai": {"languageCode": matrix}}
    if slug == "mai-transcribe-2":
        return {"azure": {"locales": [AZURE_LOCALES[matrix]]}}
    if slug == "voxtral-mini-transcribe-3":
        return {"mistral": {"language": matrix}}
    if slug == "grok-stt":
        return {"xai": {"language": matrix}}
    raise ValueError(slug)


async def call_gateway(client, slug, task, hint, data, media_type):
    body = {"audio": base64.b64encode(data).decode(), "mediaType": media_type}
    if hint == "lang":
        body["providerOptions"] = gateway_options(slug, task)
    headers = {
        "Authorization": f"Bearer {os.environ['AI_GATEWAY_API_KEY']}",
        "ai-gateway-protocol-version": "0.0.1",
        "ai-transcription-model-specification-version": "4",
        "ai-model-id": GATEWAY_MODELS[slug],
        "Content-Type": "application/json",
    }
    r = await client.post(GATEWAY_URL, headers=headers, content=json.dumps(body))
    check(r)
    d = r.json()
    cost = d.get("providerMetadata", {}).get("gateway", {}).get("cost")
    return d.get("text") or "", d.get("durationInSeconds"), float(cost) if cost else None


async def call_elevenlabs(client, slug, task, hint, data, media_type, model_id):
    fields = {"model_id": model_id, "tag_audio_events": "false"}
    if hint == "lang":
        fields["language_code"] = hint_langs(task)[1]
    files = {"file": (f"{task['id']}{media_ext(media_type)}", data, media_type)}
    r = await client.post("https://api.elevenlabs.io/v1/speech-to-text", headers={"xi-api-key": os.environ["ELEVENLABS_API_KEY"]}, data=fields, files=files)
    check(r)
    d = r.json()
    words = d.get("words") or []
    dur = max((w.get("end") or 0) for w in words) if words else None
    return d.get("text") or "", dur, None


async def call_deepgram(client, slug, task, hint, data, media_type):
    params = {"model": "nova-3", "smart_format": "true", "language": "multi" if hint == "none" else hint_langs(task)[1]}
    r = await client.post("https://api.deepgram.com/v1/listen", params=params, headers={"Authorization": f"Token {os.environ['DEEPGRAM_API_KEY']}", "Content-Type": media_type}, content=data)
    check(r)
    d = r.json()
    alt = d["results"]["channels"][0]["alternatives"][0]
    return alt.get("transcript") or "", d.get("metadata", {}).get("duration"), None


def media_ext(media_type):
    for ext, mt in MEDIA_TYPES.items():
        if mt == media_type:
            return ext
    return ".bin"


def check(r):
    if r.status_code == 429 or r.status_code >= 500:
        raise RetryableError(f"HTTP {r.status_code}: {r.text[:300]}")
    if r.status_code >= 400:
        raise RuntimeError(f"HTTP {r.status_code}: {r.text[:300]}")


class Runner:
    def __init__(self, args):
        self.args = args
        self.elevenlabs_model = args.elevenlabs_model
        self.locks = {}
        self.spend = {}
        self.counts = {}

    async def transcribe(self, client, slug, task, hint, data, media_type):
        if slug in GATEWAY_MODELS:
            return await call_gateway(client, slug, task, hint, data, media_type)
        if slug == "elevenlabs-scribe-v3":
            return await call_elevenlabs(client, slug, task, hint, data, media_type, self.elevenlabs_model)
        if slug == "deepgram-nova-3":
            return await call_deepgram(client, slug, task, hint, data, media_type)
        raise ValueError(slug)

    async def one(self, client, sem, slug, task, source, hint, path):
        async with sem:
            if self.spend.get(slug, 0.0) > self.args.max_cost:
                return
            data = path.read_bytes()
            media_type = MEDIA_TYPES.get(path.suffix, "application/octet-stream")
            secs = audio_seconds(path)
            err = None
            text = ""
            cost = None
            t0 = time.monotonic()
            for attempt in range(self.args.retries + 1):
                t0 = time.monotonic()
                try:
                    text, api_secs, cost = await self.transcribe(client, slug, task, hint, data, media_type)
                    if secs is None and api_secs:
                        secs = round(float(api_secs), 3)
                    err = None
                    break
                except (RetryableError, httpx.TransportError, httpx.TimeoutException) as e:
                    err = f"{type(e).__name__}: {e}"[:400]
                    await asyncio.sleep(min(60, 2 ** attempt + random.random() * 2))
                except Exception as e:
                    err = f"{type(e).__name__}: {e}"[:400]
                    break
            wall = round(time.monotonic() - t0, 3)
            row = {"id": task["id"], "model": slug, "source": source, "hint": hint, "text": text, "seconds_audio": secs, "seconds_wall": wall, "error": err}
            if cost is not None:
                self.spend[slug] = self.spend.get(slug, 0.0) + cost
            self.counts[slug] = self.counts.get(slug, 0) + 1
            async with self.locks[slug]:
                with (RAW / f"{slug}.jsonl").open("a", encoding="utf-8") as f:
                    f.write(json.dumps(row, ensure_ascii=False) + "\n")

    async def run(self):
        tasks = load_tasks()
        RAW.mkdir(parents=True, exist_ok=True)
        selected = [t for t in tasks.values() if (not self.args.langs or t["lang"] in self.args.langs) and (not self.args.ids or t["id"] in self.args.ids)]
        selected.sort(key=lambda t: t["id"])
        jobs = {}
        for slug in self.args.models:
            self.locks[slug] = asyncio.Lock()
            done = set()
            p = RAW / f"{slug}.jsonl"
            if p.exists():
                for line in p.read_text(encoding="utf-8").splitlines():
                    if line.strip():
                        r = json.loads(line)
                        if r.get("error") is None:
                            done.add((r["id"], r["source"], r["hint"]))
            todo = []
            for source in self.args.sources:
                for t in selected:
                    path = find_audio(source, t)
                    if path is None:
                        continue
                    for hint in self.args.hints:
                        if hint == "lang" and slug in HINT_IGNORED:
                            continue
                        if (t["id"], source, hint) not in done:
                            todo.append((t, source, hint, path))
            if self.args.limit:
                todo = todo[: self.args.limit]
            jobs[slug] = todo
            print(f"{slug}: {len(todo)} to run, {len(done)} done", file=sys.stderr, flush=True)
        limits = httpx.Limits(max_connections=200, max_keepalive_connections=100)
        async with httpx.AsyncClient(timeout=httpx.Timeout(120.0, connect=20.0), limits=limits) as client:
            coros = []
            for slug, todo in jobs.items():
                sem = asyncio.Semaphore(self.args.concurrency)
                coros += [self.one(client, sem, slug, t, s, h, p) for t, s, h, p in todo]
            random.shuffle(coros)
            await asyncio.gather(*coros)
        for slug in jobs:
            print(f"{slug}: ran {self.counts.get(slug, 0)}, gateway spend ${self.spend.get(slug, 0.0):.4f}", file=sys.stderr)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--models", nargs="+", default=ALL_MODELS)
    ap.add_argument("--sources", nargs="+", default=["tts"], choices=["tts", "tts-openai", "human"])
    ap.add_argument("--hints", nargs="+", default=["none", "lang"], choices=["none", "lang"])
    ap.add_argument("--langs", nargs="+")
    ap.add_argument("--ids", nargs="+")
    ap.add_argument("--limit", type=int, default=0)
    ap.add_argument("--concurrency", type=int, default=6)
    ap.add_argument("--retries", type=int, default=5)
    ap.add_argument("--max-cost", type=float, default=20.0)
    ap.add_argument("--elevenlabs-model", default="scribe_v3")
    args = ap.parse_args()
    for m in args.models:
        if m not in ALL_MODELS:
            sys.exit(f"unknown model {m}; choose from {ALL_MODELS}")
    load_env()
    asyncio.run(Runner(args).run())


if __name__ == "__main__":
    main()
