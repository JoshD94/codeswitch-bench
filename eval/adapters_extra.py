import argparse
import asyncio
import base64
import io
import json
import os
import sys
import time

from mutagen import File as MutagenFile

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

import run_api
from run_api import RAW, RetryableError, check, hint_langs, load_env, media_ext

RUN_ORDER = ["ko", "id", "zh", "ja", "es"]

SONIOX_MODEL = os.environ.get("SONIOX_MODEL", "stt-async-v6")
GROQ_MODEL = "whisper-large-v3-turbo"
QWEN_MODEL = "qwen3-asr-flash"

PRICING = {
    "soniox-stt-async": (0.10 / 3600, 0),
    "speechmatics-melia-1": (0.30 / 3600, 0),
    "gladia-solaria-1": (0.32 / 3600, 0),
    "revai-reverb": (0.20 / 3600, 15),
    "groq-whisper-large-v3-turbo": (0.04 / 3600, 10),
    "google-chirp-3": (0.016 / 60, 0),
    "qwen3-asr-flash": (0.000035, 0),
}

REQUIRED_ENV = {
    "soniox-stt-async": ["SONIOX_API_KEY"],
    "speechmatics-melia-1": ["SPEECHMATICS_API_KEY"],
    "gladia-solaria-1": ["GLADIA_API_KEY"],
    "revai-reverb": ["REVAI_API_KEY"],
    "groq-whisper-large-v3-turbo": ["GROQ_API_KEY"],
    "google-chirp-3": ["GOOGLE_APPLICATION_CREDENTIALS", "GCP_PROJECT"],
    "qwen3-asr-flash": ["DASHSCOPE_API_KEY"],
}

GOOGLE_LOCALES = {"en": "en-US", "id": "id-ID", "ko": "ko-KR", "zh": "cmn-Hans-CN", "es": "es-US", "ja": "ja-JP"}
SPEECHMATICS_LANGS = {"en": "en", "id": "id", "ko": "ko", "zh": "cmn", "es": "es", "ja": "ja"}
REVAI_LANGS = {"en": "en", "id": "id", "ko": "ko", "zh": "cmn", "es": "es", "ja": "ja"}


def est_cost(slug, secs):
    per_sec, min_secs = PRICING[slug]
    return per_sec * max(float(secs or 0), min_secs)


async def poll(fn, timeout=300, interval=1.0):
    t0 = time.monotonic()
    while time.monotonic() - t0 < timeout:
        done, value = await fn()
        if done:
            return value
        await asyncio.sleep(interval)
        interval = min(interval * 1.3, 5)
    raise RetryableError("poll timeout")


async def call_soniox(client, task, hint, data, media_type):
    base = "https://api.soniox.com/v1"
    h = {"Authorization": f"Bearer {os.environ['SONIOX_API_KEY']}"}
    r = await client.post(f"{base}/files", headers=h, files={"file": (f"{task['id']}{media_ext(media_type)}", data, media_type)})
    check(r)
    file_id = r.json()["id"]
    tid = None
    try:
        body = {"model": SONIOX_MODEL, "file_id": file_id}
        if hint == "lang":
            body["language_hints"] = hint_langs(task)[0]
        r = await client.post(f"{base}/transcriptions", headers=h, json=body)
        check(r)
        tid = r.json()["id"]

        async def status():
            s = await client.get(f"{base}/transcriptions/{tid}", headers=h)
            check(s)
            d = s.json()
            if d.get("status") == "error":
                raise RuntimeError(f"soniox error: {d.get('error_message')}")
            return d.get("status") == "completed", d

        await poll(status)
        r = await client.get(f"{base}/transcriptions/{tid}/transcript", headers=h)
        check(r)
        return r.json().get("text") or ""
    finally:
        if tid:
            await client.delete(f"{base}/transcriptions/{tid}", headers=h)
        await client.delete(f"{base}/files/{file_id}", headers=h)


async def call_speechmatics(client, task, hint, data, media_type):
    base = "https://eu1.asr.api.speechmatics.com/v2"
    h = {"Authorization": f"Bearer {os.environ['SPEECHMATICS_API_KEY']}"}
    tc = {"language": "multi", "model": "melia-1"}
    if hint == "lang":
        tc["language_hints"] = [SPEECHMATICS_LANGS[x] for x in hint_langs(task)[0]]
    config = {"type": "transcription", "transcription_config": tc}
    files = {"data_file": (f"{task['id']}{media_ext(media_type)}", data, media_type), "config": (None, json.dumps(config))}
    r = await client.post(f"{base}/jobs", headers=h, files=files)
    check(r)
    jid = r.json()["id"]
    try:
        async def status():
            s = await client.get(f"{base}/jobs/{jid}", headers=h)
            check(s)
            st = s.json()["job"]["status"]
            if st in ("rejected", "expired", "deleted"):
                raise RuntimeError(f"speechmatics {st}: {json.dumps(s.json())[:300]}")
            return st == "done", None

        await poll(status)
        r = await client.get(f"{base}/jobs/{jid}/transcript", params={"format": "txt"}, headers=h)
        check(r)
        return " ".join(ln.strip() for ln in r.text.splitlines() if ln.strip() and not ln.startswith("SPEAKER:"))
    finally:
        await client.delete(f"{base}/jobs/{jid}", params={"force": "true"}, headers=h)


async def call_gladia(client, task, hint, data, media_type):
    base = os.environ.get("GLADIA_BASE_URL", "https://api.gladia.io").rstrip("/") + "/v2"
    h = {"x-gladia-key": os.environ["GLADIA_API_KEY"]}
    r = await client.post(f"{base}/upload", headers=h, files={"audio": (f"{task['id']}{media_ext(media_type)}", data, media_type)})
    check(r)
    audio_url = r.json()["audio_url"]
    lc = {"code_switching": True}
    if hint == "lang":
        lc["languages"] = hint_langs(task)[0]
    r = await client.post(f"{base}/pre-recorded", headers=h, json={"audio_url": audio_url, "model": "solaria-1", "language_config": lc})
    check(r)
    jid = r.json()["id"]

    async def status():
        s = await client.get(f"{base}/pre-recorded/{jid}", headers=h)
        check(s)
        d = s.json()
        if d.get("status") == "error":
            raise RuntimeError(f"gladia error: {d.get('error_code')}")
        return d.get("status") == "done", d

    d = await poll(status)
    await client.delete(f"{base}/pre-recorded/{jid}", headers=h)
    return ((d.get("result") or {}).get("transcription") or {}).get("full_transcript") or ""


async def call_revai(client, task, hint, data, media_type):
    base = "https://api.rev.ai/speechtotext/v1"
    h = {"Authorization": f"Bearer {os.environ['REVAI_API_KEY']}"}
    opts = {"transcriber": "machine", "language": REVAI_LANGS[hint_langs(task)[1]] if hint == "lang" else "auto"}
    files = {"media": (f"{task['id']}{media_ext(media_type)}", data, media_type), "options": (None, json.dumps(opts))}
    r = await client.post(f"{base}/jobs", headers=h, files=files)
    check(r)
    jid = r.json()["id"]
    try:
        async def status():
            s = await client.get(f"{base}/jobs/{jid}", headers=h)
            check(s)
            d = s.json()
            if d.get("status") == "failed":
                raise RuntimeError(f"revai failed: {d.get('failure')}: {d.get('failure_detail')}")
            return d.get("status") == "transcribed", d

        await poll(status)
        r = await client.get(f"{base}/jobs/{jid}/transcript", headers={**h, "Accept": "text/plain"})
        check(r)
        lines = [ln.split("    ", 2)[-1] if ln.startswith("Speaker") else ln for ln in r.text.splitlines()]
        return " ".join(x.strip() for x in lines if x.strip())
    finally:
        await client.delete(f"{base}/jobs/{jid}", headers=h)


async def call_groq(client, task, hint, data, media_type):
    fields = {"model": GROQ_MODEL, "response_format": "json", "temperature": "0"}
    if hint == "lang":
        fields["language"] = hint_langs(task)[1]
    files = {"file": (f"{task['id']}{media_ext(media_type)}", data, media_type)}
    r = await client.post("https://api.groq.com/openai/v1/audio/transcriptions", headers={"Authorization": f"Bearer {os.environ['GROQ_API_KEY']}"}, data=fields, files=files)
    check(r)
    return (r.json().get("text") or "").strip()


class GoogleToken:
    def __init__(self):
        self.creds = None
        self.lock = asyncio.Lock()

    async def get(self):
        async with self.lock:
            if self.creds is None:
                from google.oauth2 import service_account

                self.creds = service_account.Credentials.from_service_account_file(os.environ["GOOGLE_APPLICATION_CREDENTIALS"], scopes=["https://www.googleapis.com/auth/cloud-platform"])
            if not self.creds.valid:
                from google.auth.transport.requests import Request

                await asyncio.to_thread(self.creds.refresh, Request())
            return self.creds.token


GOOGLE_TOKEN = GoogleToken()


async def call_google(client, task, hint, data, media_type):
    loc = os.environ.get("GOOGLE_STT_LOCATION_ID", "eu") if task["lang"] == "id" else os.environ.get("GOOGLE_STT_LOCATION", "us")
    project = os.environ["GCP_PROJECT"]
    langs = [GOOGLE_LOCALES[x] for x in hint_langs(task)[0]] if hint == "lang" else ["auto"]
    body = {"config": {"autoDecodingConfig": {}, "model": "chirp_3", "languageCodes": langs}, "content": base64.b64encode(data).decode()}
    token = await GOOGLE_TOKEN.get()
    url = f"https://{loc}-speech.googleapis.com/v2/projects/{project}/locations/{loc}/recognizers/_:recognize"
    r = await client.post(url, headers={"Authorization": f"Bearer {token}"}, json=body)
    check(r)
    return " ".join((res.get("alternatives") or [{}])[0].get("transcript", "").strip() for res in r.json().get("results", [])).strip()


async def call_qwen(client, task, hint, data, media_type):
    uri = f"data:{media_type};base64,{base64.b64encode(data).decode()}"
    asr = {"enable_itn": False}
    if hint == "lang":
        asr["language"] = hint_langs(task)[1]
    body = {"model": QWEN_MODEL, "messages": [{"role": "user", "content": [{"type": "input_audio", "input_audio": {"data": uri}}]}], "stream": False, "asr_options": asr}
    r = await client.post("https://dashscope-intl.aliyuncs.com/compatible-mode/v1/chat/completions", headers={"Authorization": f"Bearer {os.environ['DASHSCOPE_API_KEY']}"}, json=body)
    check(r)
    return (r.json()["choices"][0]["message"].get("content") or "").strip()


ADAPTERS = {
    "soniox-stt-async": call_soniox,
    "speechmatics-melia-1": call_speechmatics,
    "gladia-solaria-1": call_gladia,
    "revai-reverb": call_revai,
    "groq-whisper-large-v3-turbo": call_groq,
    "google-chirp-3": call_google,
    "qwen3-asr-flash": call_qwen,
}


def bytes_seconds(data):
    try:
        f = MutagenFile(io.BytesIO(data))
        return round(float(f.info.length), 3) if f is not None and f.info is not None else None
    except Exception:
        return None


def prior_spend(slug):
    p = RAW / f"{slug}.jsonl"
    total = 0.0
    if p.exists():
        for line in p.read_text(encoding="utf-8").splitlines():
            if line.strip():
                r = json.loads(line)
                if r.get("error") is None:
                    total += est_cost(slug, r.get("seconds_audio"))
    return total


class ExtraRunner(run_api.Runner):
    def __init__(self, args):
        super().__init__(args)
        for slug in args.models:
            self.spend[slug] = prior_spend(slug)
        self.rate_lock = asyncio.Lock()
        self.next_slot = 0.0

    async def throttle(self):
        if not self.args.rpm:
            return
        async with self.rate_lock:
            wait = self.next_slot - time.monotonic()
            if wait > 0:
                await asyncio.sleep(wait)
            self.next_slot = max(self.next_slot, time.monotonic()) + 60.0 / self.args.rpm

    async def transcribe(self, client, slug, task, hint, data, media_type):
        await self.throttle()
        text = await ADAPTERS[slug](client, task, hint, data, media_type)
        secs = bytes_seconds(data)
        return text, secs, est_cost(slug, secs)

    async def run_ordered(self):
        langs = self.args.langs or RUN_ORDER
        for lang in [x for x in RUN_ORDER if x in langs]:
            if any(self.spend.get(s, 0) > self.args.max_cost for s in self.args.models):
                print(f"COST CAP reached {self.spend}", file=sys.stderr, flush=True)
                break
            self.args.langs = [lang]
            await self.run()
        for slug in self.args.models:
            print(f"{slug}: est total spend ${self.spend.get(slug, 0.0):.4f}", file=sys.stderr)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--models", nargs="+", required=True, choices=list(ADAPTERS))
    ap.add_argument("--sources", nargs="+", default=["tts"], choices=["tts", "tts-openai", "human"])
    ap.add_argument("--hints", nargs="+", default=["none", "lang"], choices=["none", "lang"])
    ap.add_argument("--langs", nargs="+")
    ap.add_argument("--ids", nargs="+")
    ap.add_argument("--limit", type=int, default=0)
    ap.add_argument("--concurrency", type=int, default=6)
    ap.add_argument("--retries", type=int, default=5)
    ap.add_argument("--max-cost", type=float, default=10.0)
    ap.add_argument("--rpm", type=float, default=0)
    args = ap.parse_args()
    args.elevenlabs_model = None
    load_env()
    for m in args.models:
        missing = [k for k in REQUIRED_ENV[m] if not os.environ.get(k)]
        if missing:
            sys.exit(f"{m}: missing env {missing}")
    asyncio.run(ExtraRunner(args).run_ordered())


if __name__ == "__main__":
    main()
