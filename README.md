# CodeSwitch Bench

Frontier AI Evals Hackathon at Cornell, Voice track (December 5, 2026).

Speech-to-text models score about 98% word accuracy, but they still miss the one word that matters when a speaker switches language mid-sentence: "i wanna go 洗澡 now", "meeting-nya di-reschedule ya". This eval tests that on real speech.

Results: [codeswitch-bench.vercel.app](https://codeswitch-bench.vercel.app), dev copy on Cloudflare Pages at [codeswitch-bench.pages.dev](https://codeswitch-bench.pages.dev) (source in [`web/`](web/README.md)).

## What it tests

- English sentences with a single foreign word or phrase
- Indonesian and Malay with English roots and Indonesian affixes ("di-follow up", "meeting-nya", "nge-print")
- Business key phrases (product names, POs, deadlines, numbers) where one wrong word changes the meaning
- Real recorded speech, not text-to-speech audio

## Grading

Each clip passes or fails on its switched key phrase, checked by code against a list of accepted spellings (洗澡 / xǐzǎo / xizao). Full-clip WER is reported as a secondary number.

## Running

Needs [uv](https://docs.astral.sh/uv/) and keys in `.env` (`AI_GATEWAY_API_KEY`, `ELEVENLABS_API_KEY`, `DEEPGRAM_API_KEY`).

```
uv sync
uv run python eval/run_api.py                       # all API models, TTS audio, hint none + lang
uv run python eval/run_api.py --sources human       # human recordings
uv run python eval/run_api.py --models grok-stt --langs zh --limit 10
uv run python eval/grade.py                         # results/graded.jsonl + results/summary.json
```

- Audio is read from `audio/<tts|human>/<lang>/<id>.(wav|webm|mp3)`. Raw transcripts go to `results/raw/<model>.jsonl`, one line per (id, source, hint). Reruns skip rows already done without error, so a run can be stopped and resumed.
- API models: seven through the Vercel AI Gateway (`gpt-transcribe`, `gpt-4o-transcribe`, `gemini-3.5-transcribe`, `assemblyai-stt-3.7`, `mai-transcribe-2`, `voxtral-mini-transcribe-3`, `grok-stt`), plus ElevenLabs `scribe_v3` and Deepgram `nova-3` direct.
- Hint `none` sends no language. Hint `lang` sends English plus the task language where the API takes a list (gpt-transcribe), otherwise the sentence's matrix language (English for 1a/1b, the task language for 2a/2b/3). Deepgram uses `language=multi` without a hint.
- Grading normalizes both sides (NFKC, casefold, punctuation removed, hyphens and spaces collapsed, traditional to simplified Chinese) and passes a key when any `accept` form appears; lenient also counts `accept_translit`. A clip passes when all its keys pass. MER is CER over CJK, kana and hangul plus WER over Latin words. The summary gives pass rates with 95% bootstrap intervals by model, language, category, source and hint, plus mean MER and an approximate cost per model.

## Mini-50 (Vals AI upload)

A 50-clip version of the benchmark (2 per language and category) for the hosted Vals AI platform. Review page: [codeswitch-bench.pages.dev/review/mini50.html](https://codeswitch-bench.pages.dev/review/mini50.html).

- `scripts/pick_mini.py` (seeded) compares four selection methods on held-out models and writes `tasks/mini50_selection.json` and [`results/mini_ablation.md`](results/mini_ablation.md). Hand-review swaps live in `tasks/mini50_swaps.json`.
- `scripts/build_mini.py` writes `tasks/mini50.jsonl` (id, lang, category, audio path and URL, reference, keys with accept lists and a regex each) and `mini50/`: `audio/*.mp3` (ElevenLabs TTS), `vals_suite.json` (Vals SDK/CLI), `vals_import.zip` (web import), `regex_check.json`, and this page.
- Grading: each key phrase is one Vals `regex` check: any accepted spelling, case-insensitive, tolerant of spaces, hyphens, punctuation and diacritics. A clip passes when all its checks pass. On past transcripts of these clips the regex checks agree with `eval/grade.py` (lenient) on 1,111 of 1,112 rows.
- Upload (needs `VALS_API_KEY`): `cd mini50 && vals suite create -f vals_suite.json`, then `vals suite run -s <suite_id> --model <provider/model>`.

## Prior work

- [CoSE-E](https://arxiv.org/abs/2609.35645) ([data](https://huggingface.co/datasets/ServiceNow-AI/asr_codeswitched)): enterprise code-switching, synthetic audio only
- [CS-FLEURS](https://huggingface.co/datasets/byan/cs-fleurs): 113 language pairs, read or generated speech
- [CS-Dialogue](https://arxiv.org/abs/2502.18913): real Mandarin–English conversation
- [HiKE](https://arxiv.org/abs/2509.24613): Korean–English
- [PIER](https://github.com/enesyugan/PIER-CodeSwitching-Evaluation): switched-word-only error metric

## Team

Joshua Dirga, Enzo Hiu, Chimdi Ejiogu, Junghoon Kim

## Human voice recorder

`recorder/` is a phone-friendly Vercel app (https://codeswitch-recorder.vercel.app, dev copy at https://codeswitch-recorder.pages.dev) where speakers record the 50 human sentences per language (ids 001–010 of each category). Clips go to a private Vercel Blob store as `human/<lang>/<id>.<ext>` with a `<id>.json` sidecar holding the speaker name.

`scripts/deploy-cloudflare [web|recorder|all]` builds and deploys both apps to the personal Cloudflare Pages projects `codeswitch-bench` and `codeswitch-recorder`. Pages Functions in `recorder/functions/api/` mirror `recorder/api/` and sign Vercel Blob client tokens with the same store (`BLOB_READ_WRITE_TOKEN` is a Pages secret); `web/functions/audio/` adds byte-range replies that iPhone Safari needs for audio.

Pull everything (needs `BLOB_READ_WRITE_TOKEN` in `.env`, plus `ffmpeg` and `curl`):

    python3 scripts/pull_human.py

Result: `audio/human/<lang>/<id>.wav` (16 kHz mono), `<id>.json` sidecars, originals in `audio/human/_raw/`.
