import json
import sys
from collections import Counter, defaultdict
from datetime import UTC, datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "eval"))

import grade

OUT = ROOT / "web" / "public" / "results.json"
AGREEMENT = ROOT / "results" / "agreement.json"
MIN_ROWS = 200
EXCLUDED = {"groq-whisper-large-v3-turbo"}
VOICES = [
    {"id": "tts", "name": "ElevenLabs voice"},
    {"id": "tts-openai", "name": "OpenAI voice"},
    {"id": "human", "name": "Human"},
]
CORE_SOURCES = {"tts", "human"}

LANGUAGES = [
    {"id": "id", "name": "Indonesian"},
    {"id": "ko", "name": "Korean"},
    {"id": "zh", "name": "Mandarin"},
    {"id": "es", "name": "Spanish"},
    {"id": "ja", "name": "Japanese"},
]
CATEGORIES = [
    {"id": "1a", "name": "English sentence, one random foreign word"},
    {"id": "1b", "name": "English sentence, one foreign word with no English equivalent"},
    {"id": "2a", "name": "Foreign sentence, one random English word"},
    {"id": "2b", "name": "Foreign sentence, one English loanword"},
    {"id": "3", "name": "Clause switch"},
]
MODELS = {
    "gpt-transcribe": ("OpenAI gpt-transcribe", "OpenAI", "closed"),
    "gpt-4o-transcribe": ("OpenAI gpt-4o-transcribe", "OpenAI", "closed"),
    "gemini-3.5-transcribe": ("Gemini 3.5 Transcribe", "Google", "closed"),
    "assemblyai-stt-3.7": ("AssemblyAI Universal 3.7", "AssemblyAI", "closed"),
    "mai-transcribe-2": ("Azure MAI-Transcribe-2", "Microsoft", "closed"),
    "voxtral-mini-transcribe-3": ("Mistral Voxtral Mini Transcribe", "Mistral", "closed"),
    "grok-stt": ("xAI Grok STT", "xAI", "closed"),
    "elevenlabs-scribe-v3": ("ElevenLabs Scribe v3", "ElevenLabs", "closed"),
    "deepgram-nova-3": ("Deepgram Nova-3", "Deepgram", "closed"),
    "speechmatics-melia-1": ("Speechmatics Melia-1", "Speechmatics", "closed"),
    "gladia-solaria-1": ("Gladia Solaria-1", "Gladia", "closed"),
    "google-chirp-3": ("Google Chirp 3", "Google Cloud", "closed"),
    "soniox-stt-async": ("Soniox STT async", "Soniox", "closed"),
    "wispr-flow": ("Wispr Flow", "Wispr", "closed"),
    "speechmatics-melia-1": ("Speechmatics Melia-1", "Speechmatics", "closed"),
    "gladia-solaria-1": ("Gladia Solaria-1", "Gladia", "closed"),
    "google-chirp-3": ("Google Chirp 3", "Google", "closed"),
    "soniox-stt-async": ("Soniox stt-async-v6", "Soniox", "closed"),
    "groq-whisper-large-v3-turbo": ("Whisper v3-turbo (Groq)", "Groq", "open"),
    "whisper-large-v3": ("Whisper large-v3", "OpenAI", "open"),
    "whisper-large-v3-turbo": ("Whisper large-v3-turbo", "OpenAI", "open"),
    "qwen3-asr-1.7b": ("Qwen3-ASR 1.7B", "Alibaba Qwen", "open"),
    "qwen3-asr-0.6b": ("Qwen3-ASR 0.6B", "Alibaba Qwen", "open"),
    "fun-asr-mlt-nano": ("Fun-ASR-MLT-Nano", "Alibaba FunAudioLLM", "open"),
    "sensevoice-small": ("SenseVoice Small", "Alibaba FunAudioLLM", "open"),
    "paraformer-zh": ("Paraformer-zh", "Alibaba FunAudioLLM", "open"),
    "omnilingual-ctc-300m": ("Omnilingual CTC 300M", "Meta", "open"),
    "groq-whisper-large-v3-turbo": ("Whisper large-v3-turbo (Groq API)", "Groq", "open"),
}
MEASURED_SPEND_PER_RUN = {
    "gpt-transcribe": 0.36,
    "gpt-4o-transcribe": 0.29,
    "gemini-3.5-transcribe": 0.40,
    "assemblyai-stt-3.7": 0.28,
    "mai-transcribe-2": 0.12,
    "voxtral-mini-transcribe-3": 0.21,
    "grok-stt": 0.12,
    "elevenlabs-scribe-v3": 0.26,
    "deepgram-nova-3": 0.37,
    "gladia-solaria-1": 0.37,
    "google-chirp-3": 1.12,
    "groq-whisper-large-v3-turbo": 0.14,
}

LIST_PRICE_PER_HOUR = {
    "speechmatics-melia-1": 0.30,
    "gladia-solaria-1": 0.32,
    "google-chirp-3": 0.96,
    "soniox-stt-async": 0.10,
    "groq-whisper-large-v3-turbo": 0.04,
}
PRICE_NOTE = {"wispr-flow": "Subscription"}


def slug(model):
    return model.replace(".", "-")


def reference_hours(rows):
    seconds = {}
    for r in rows:
        if r["hint"] == "none" and r["source"] == "tts" and r.get("seconds_audio"):
            seconds.setdefault(r["model"], {})[r["id"]] = r["seconds_audio"]
    full = [sum(v.values()) for v in seconds.values() if len(v) >= 1240]
    if not full:
        return None
    return sorted(full)[len(full) // 2] / 3600


def pick_examples(graded_rows, tasks, model_ids):
    by_task = defaultdict(list)
    for r in graded_rows:
        by_task[r["id"]].append(r)
    picks = []
    for lang in grade.LANGS:
        for cat in [c["id"] for c in CATEGORIES]:
            ids = sorted(t for t, v in tasks.items() if v["lang"] == lang and v["category"] == cat)
            scored = []
            for tid in ids:
                rows = [r for r in by_task.get(tid, []) if r["hint"] == "none" and r["source"] == "tts"]
                if len(rows) < 6:
                    continue
                p = sum(1 for r in rows if r["pass_strict"]) / len(rows)
                scored.append((abs(p - 0.5), tid))
            scored.sort()
            chosen = [t for _, t in scored[:2]]
            if ids and ids[0] not in chosen:
                chosen.append(ids[0])
            picks.extend(chosen)
    return picks


def main():
    tasks = grade.load_tasks()
    raw_rows = [
        r
        for r in grade.load_raw()
        if r["id"] in tasks and r["model"] not in EXCLUDED and not (r["model"] in grade.HINT_IGNORED and r["hint"] == "lang")
    ]
    ok_rows = [r for r in raw_rows if r.get("error") is None]
    graded_rows = grade.apply_adjudications([grade.grade_row(r, tasks[r["id"]]) for r in ok_rows], tasks)

    counts = defaultdict(Counter)
    clips = defaultdict(set)
    voice_clips = defaultdict(lambda: defaultdict(set))
    for r in graded_rows:
        counts[r["model"]]["rows"] += 1
        counts[r["model"]][r["source"]] += 1
        if r["hint"] == "none":
            voice_clips[r["model"]][r["source"]].add(r["id"])
            if r["source"] in CORE_SOURCES:
                clips[r["model"]].add((r["id"], r["source"]))
    full_clips = max((len(v) for v in clips.values()), default=0)
    shown = sorted(
        (m for m, c in counts.items() if c["rows"] >= MIN_ROWS and m in MODELS),
        key=lambda m: (MODELS[m][2] != "closed", m),
    )

    hours = reference_hours(ok_rows)
    models = []
    for m in shown:
        name, vendor, access = MODELS[m]
        spend = MEASURED_SPEND_PER_RUN.get(m)
        cost = round(spend / hours, 2) if spend and hours else LIST_PRICE_PER_HOUR.get(m)
        n_clips = len(clips[m])
        if m == "wispr-flow":
            note = f"{n_clips:,}-clip subset"
        elif n_clips < full_clips:
            note = f"Partial: {n_clips:,} of {full_clips:,} clips"
        else:
            note = None
        models.append(
            {
                "id": slug(m),
                "name": name,
                "vendor": vendor,
                "access": access,
                "costPerHour": cost,
                "rows": counts[m]["rows"],
                "humanRows": counts[m]["human"],
                "ttsRows": counts[m]["tts"],
                "voiceRows": {v["id"]: counts[m][v["id"]] for v in VOICES if counts[m][v["id"]]},
                "voiceClips": {v: len(ids) for v, ids in sorted(voice_clips[m].items())},
                "clips": n_clips,
                "fullClips": full_clips,
                "partial": note is not None,
                "note": note,
                "priceNote": PRICE_NOTE.get(m),
            }
        )

    buckets = defaultdict(list)
    for r in graded_rows:
        if r["model"] in shown:
            buckets[(r["model"], r["lang"], r["category"], r["source"], r["hint"] == "lang")].append(r)
    cells = []
    for (m, lang, cat, voice, hint), rows in sorted(buckets.items()):
        mers = [x["mer"] for x in rows if x["mer"] is not None]
        cells.append(
            {
                "model": slug(m),
                "lang": lang,
                "category": cat,
                "voice": voice,
                "hint": hint,
                "n": len(rows),
                "strict": sum(1 for x in rows if x["pass_strict"]),
                "lenient": sum(1 for x in rows if x["pass_lenient"]),
                "adjudicated": sum(1 for x in rows if x["pass_adjudicated"]),
                "failLabels": dict(sorted(Counter(x["fail_label"] for x in rows if x["fail_label"]).items())),
                "mer": round(sum(mers) / len(mers), 4) if mers else 0,
            }
        )

    shown_set = set(shown)
    by_task = defaultdict(list)
    for r in graded_rows:
        if r["model"] in shown_set:
            by_task[r["id"]].append(r)
    examples = []
    for tid in pick_examples(graded_rows, tasks, shown_set):
        t = tasks[tid]
        runs = [
            {
                "model": slug(r["model"]),
                "voice": r["source"],
                "hint": r["hint"] == "lang",
                "transcript": r["text"],
                "strict": r["pass_strict"],
                "lenient": r["pass_lenient"],
                "adjudicated": r["pass_adjudicated"],
                "failLabel": r["fail_label"],
            }
            for r in sorted(by_task[tid], key=lambda x: (x["model"], x["source"], x["hint"]))
        ]
        examples.append(
            {
                "id": tid,
                "lang": t["lang"],
                "category": t["category"],
                "text": t["text"],
                "keys": [
                    {
                        "text": k["text"],
                        "accept": k["accept"],
                        "acceptTranslit": k.get("accept_translit", []),
                        "gloss": k.get("gloss", ""),
                    }
                    for k in t["keys"]
                ],
                "runs": runs,
            }
        )

    voices = []
    for v in VOICES:
        expected = len(tasks) if v["id"] != "human" else max((len(c.get("human", ())) for c in voice_clips.values()), default=0)
        have = [len(voice_clips[m].get(v["id"], ())) for m in shown]
        if any(have):
            voices.append({**v, "clips": expected, "models": sum(1 for h in have if h)})

    result = {
        "schemaVersion": 1,
        "preview": False,
        "generatedAt": datetime.now(UTC).strftime("%Y-%m-%dT%H:%M:%SZ"),
        "languages": LANGUAGES,
        "categories": CATEGORIES,
        "voices": voices,
        "models": models,
        "cells": cells,
        "examples": examples,
        "agreement": json.loads(AGREEMENT.read_text(encoding="utf-8")) if AGREEMENT.exists() else None,
    }
    OUT.write_text(json.dumps(result, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"{OUT}: {len(models)} models, {len(cells)} cells, {len(examples)} examples, {OUT.stat().st_size // 1024} KB")
    for m in models:
        vc = " ".join(f"{k}={v}" for k, v in m["voiceClips"].items())
        print(f"  {m['id']:28} {m['access']:6} rows={m['rows']:5} clips={m['clips']:5} {vc} cost/h={m['costPerHour']} {m['note'] or ''}")
    skipped = sorted(m for m in counts if m not in shown_set)
    if skipped:
        print(f"hidden (<{MIN_ROWS} rows):", ", ".join(f"{m}={counts[m]['rows']}" for m in skipped))


if __name__ == "__main__":
    main()
