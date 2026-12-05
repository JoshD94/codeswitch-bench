# CodeSwitch Bench

Speech-to-text models score about 98% word accuracy, but they still miss the one word that matters when a speaker switches language mid-sentence: "i wanna go 洗澡 now", "meeting-nya di-reschedule ya". CodeSwitch Bench checks that word. It has 1,250 sentences across five language pairs with English (Indonesian, Korean, Mandarin, Spanish, Japanese) and five switch types, two synthetic voices plus human recordings, and grades 22 speech-to-text systems on whether each switched key phrase comes out right.

- Results site: [codeswitch-bench.pages.dev](https://codeswitch-bench.pages.dev)
- Recorder for human clips: [codeswitch-recorder.pages.dev](https://codeswitch-recorder.pages.dev)
- Report: [docs/REPORT.md](docs/REPORT.md)
- Explainer video (58 s): [web/public/video/explainer.mp4](web/public/video/explainer.mp4)
- Related work map: [docs/landscape.html](docs/landscape.html)

Built at the Frontier AI Evals Hackathon at Cornell, Voice track, 5 December 2026.

## Reproduce

Needs [uv](https://docs.astral.sh/uv/). Copy `.env.example` to `.env` and fill the keys for the providers you want.

```
uv sync
uv run python eval/run_api.py --models gpt-4o-transcribe --langs zh --limit 10
uv run python eval/grade.py
```

`scripts/verify` checks the task files and Python sources; `scripts/verify --web` also lints, typechecks and builds the site and the recorder. The Mini-50 (`tasks/subsets/mini50.jsonl`) is a 50-clip subset that keeps the full ranking (held-out Kendall τ 0.849, MAE 4.2 pts over 100 splits of 20 models; [details](results/mini_ablation.md)). It is uploaded to the Vals AI platform as a test suite but not yet run there (a run needs a provider key), so no Vals scores are claimed. The full run list (all models, sources, adjudication, open models on Modal) is in the [report](docs/REPORT.md#reproduce).

## Layout

| Path | What it holds |
|---|---|
| `tasks/` | Benchmark data: `<lang>.jsonl` (250 tasks each) and `SPEC.md` |
| `tasks/subsets/` | The human recording set (`human_subset*`, review notes) and the Mini-50 (`mini50*`) |
| `mini50/` | Mini-50 audio and the Vals AI suite files |
| `audio/` | Synthetic audio: `tts/` (ElevenLabs), `tts-openai/` (OpenAI); human clips are pulled to `audio/human/` and gitignored |
| `eval/` | Runners for API models (`run_api.py`, `adapters_extra.py`), grading (`grade.py`), LLM adjudication (`adjudicate.py`, `rubric.md`) |
| `open-models/` | Runners for open models, locally or on Modal |
| `results/` | Raw transcripts (`raw/<model>.jsonl`), grades, summary, agreement, findings, Mini-50 ablation |
| `scripts/` | Task validation, TTS generation, subset picking, site data builds, deploy |
| `web/` | Results site (Vite + React) |
| `recorder/` | Phone recorder for human clips |
| `docs/` | Report and related-work map |

## Grading in one paragraph

Each clip passes or fails on its switched key phrase, checked by code against a list of accepted spellings (洗澡 / xǐzǎo / xizao). Strict counts only the listed spellings; lenient also counts transliterations such as katakana loanwords; adjudicated sends every lenient failure to Claude Haiku with a rubric that allows only formatting differences and labels the failure type. Mixed error rate over the whole clip is a secondary number. Details and agreement figures are in the [report](docs/REPORT.md#grading).

## Prior work

- [CoSE-E](https://arxiv.org/abs/2609.35645) ([data](https://huggingface.co/datasets/ServiceNow-AI/asr_codeswitched)): enterprise code-switching, synthetic audio only
- [CS-FLEURS](https://huggingface.co/datasets/byan/cs-fleurs): 113 language pairs, read or generated speech
- [CS-Dialogue](https://arxiv.org/abs/2502.18913): real Mandarin–English conversation
- [HiKE](https://arxiv.org/abs/2509.24613): Korean–English
- [PIER](https://github.com/enesyugan/PIER-CodeSwitching-Evaluation): switched-word-only error metric

## Human recordings

`recorder/` is a phone-friendly app where speakers record the human set. Clips go to a private Vercel Blob store as `human/<lang>/<id>.<ext>` with a `<id>.json` sidecar. `python3 scripts/pull_human.py` (needs `BLOB_READ_WRITE_TOKEN`, `ffmpeg`, `curl`) writes `audio/human/<lang>/<id>.wav` at 16 kHz mono. `scripts/deploy-cloudflare [web|recorder|all]` deploys both apps to Cloudflare Pages.

## Team

- Joshua Dirga ([@JoshD94](https://github.com/JoshD94))
- Enzo Hiu ([@cvepo](https://github.com/cvepo))
- Chimdi Ejiogu ([@cejiogu](https://github.com/cejiogu))
- Junghoon Kim ([@jhkim2275](https://github.com/jhkim2275))

## License

Code and task data: MIT ([LICENSE](LICENSE)). Audio terms: [DATA_LICENSE.md](DATA_LICENSE.md).
