# CodeSwitch Bench

Frontier AI Evals Hackathon at Cornell, Voice track (December 5, 2026).

Speech-to-text models score about 98% word accuracy, but they still miss the one word that matters when a speaker switches language mid-sentence: "i wanna go 洗澡 now", "meeting-nya di-reschedule ya". This eval tests that on real speech.

## What it tests

- English sentences with a single foreign word or phrase
- Indonesian and Malay with English roots and Indonesian affixes ("di-follow up", "meeting-nya", "nge-print")
- Business key phrases (product names, POs, deadlines, numbers) where one wrong word changes the meaning
- Real recorded speech, not text-to-speech audio

## Grading

Each clip passes or fails on its switched key phrase, checked by code against a list of accepted spellings (洗澡 / xǐzǎo / xizao). Full-clip WER is reported as a secondary number.

## Prior work

- [CoSE-E](https://arxiv.org/abs/2609.35645) ([data](https://huggingface.co/datasets/ServiceNow-AI/asr_codeswitched)): enterprise code-switching, synthetic audio only
- [CS-FLEURS](https://huggingface.co/datasets/byan/cs-fleurs): 113 language pairs, read or generated speech
- [CS-Dialogue](https://arxiv.org/abs/2502.18913): real Mandarin–English conversation
- [HiKE](https://arxiv.org/abs/2509.24613): Korean–English
- [PIER](https://github.com/enesyugan/PIER-CodeSwitching-Evaluation): switched-word-only error metric

## Team

Joshua Dirga, Enzo Hiu, Chimdi Ejiogu, Junghoon Kim

## Human voice recorder

`recorder/` is a phone-friendly Vercel app (https://codeswitch-recorder.vercel.app) where speakers record the 50 human sentences per language (ids 001–010 of each category). Clips go to a private Vercel Blob store as `human/<lang>/<id>.<ext>` with a `<id>.json` sidecar holding the speaker name.

Pull everything (needs `BLOB_READ_WRITE_TOKEN` in `.env`, plus `ffmpeg` and `curl`):

    python3 scripts/pull_human.py

Result: `audio/human/<lang>/<id>.wav` (16 kHz mono), `<id>.json` sidecars, originals in `audio/human/_raw/`.
