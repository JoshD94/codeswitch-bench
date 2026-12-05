# Local open-source STT on deli (CPU only)

One CLI for eight models. Everything lives in `~/codeswitch-local/` on deli (HF cache in `hf/`, about 24 GB with venvs).

```
cd ~/codeswitch-local
HF_HOME=$PWD/hf .venv/bin/python transcribe_local.py --model sensevoice-small --audio clips/smoke --language auto --out results.jsonl
```

Use `.venv-qwen/bin/python` for `qwen3-asr-*` and `.venv-omni/bin/python` for `omnilingual-ctc-300m`; every other model uses `.venv`. `--audio` is one file or a folder. Each output line is `{model, file, text, language_hint, language_detected, seconds_audio, seconds_wall, load_seconds, peak_rss_mb}`. `--language` takes `auto` or a code such as `zh`, `en`, `id`.

Setup: `setup_deli.sh` builds the three venvs. `smoke_deli.sh MODEL...` runs a folder of clips per model.

| `--model` | Backend | Weights |
|---|---|---|
| `whisper-large-v3-turbo` | faster-whisper, int8 | mobiuslabsgmbh/faster-whisper-large-v3-turbo |
| `whisper-large-v3` | faster-whisper, int8 | Systran/faster-whisper-large-v3 |
| `sensevoice-small` | funasr | FunAudioLLM/SenseVoiceSmall |
| `fun-asr-mlt-nano` | funasr, remote code | FunAudioLLM/Fun-ASR-MLT-Nano-2512 |
| `paraformer-zh` | funasr | funasr/paraformer-zh |
| `qwen3-asr-0.6b`, `qwen3-asr-1.7b` | qwen-asr, fp32 | Qwen/Qwen3-ASR-0.6B, Qwen/Qwen3-ASR-1.7B |
| `omnilingual-ctc-300m` | omnilingual-asr (fairseq2), no language given | omniASR_CTC_300M |

## Measured on deli (i7-11850H, 16 threads, no GPU)

Nine FLEURS test clips (3 zh, 3 id, 3 en, 7 to 14 s each), one at a time. RTF is wall seconds over audio seconds, so under 1 is faster than real time. Peak RAM is the whole process including model load.

| Model | RTF | Peak RAM | Load |
|---|---|---|---|
| paraformer-zh | 0.022 | 2.4 GB | 29 s |
| sensevoice-small | 0.028 | 2.5 GB | 35 s |
| omnilingual-ctc-300m | 0.200 | 1.9 GB | 42 s |
| fun-asr-mlt-nano | 0.262 | 5.1 GB | 64 s |
| qwen3-asr-0.6b | 0.304 | 4.7 GB | 58 s |
| qwen3-asr-1.7b | 0.752 | 10.3 GB | 122 s |
| whisper-large-v3-turbo | 0.832 | 2.2 GB | 2 s |
| whisper-large-v3 | 1.192 | 4.3 GB | 4 s |

## Notes

- Paraformer-zh and SenseVoice Small are fast but not Indonesian models: on the Indonesian clips they produce Latin gibberish or Korean text.
- Fun-ASR-MLT-Nano, both Qwen3-ASR sizes, both Whisper models and Omnilingual transcribe zh, id and en correctly on these clips.
- faster-whisper reads audio through librosa here, because the newest PyAV rejects an argument faster-whisper passes.
- Omnilingual needed `torchaudio==2.8.0` and `numpy>=2` in its venv to import.
- Timings are single-run on a throttling laptop (n=1 per clip), so treat them as rough.

## Benchmark runs (2026-12-05)

`bench_run.py` runs one model over `tasks/*.jsonl` and `audio/<source>/<lang>/<id>.mp3` and appends rows to `results/raw/<model>.jsonl` (`id, model, source, hint, text, seconds_audio, seconds_wall, error`). It skips rows already present, so a rerun resumes. `--hints none,lang` adds the matrix-language hint (`en` for 1a/1b, the task language otherwise). `--backend mlx` runs Whisper on Apple silicon through mlx-whisper.

`modal_app.py` runs the same loop with inference on a Modal L4 GPU: `modal run open-models/modal_app.py --model qwen3-asr-1.7b --root . --out results/raw/qwen3-asr-1.7b.jsonl` (Modal tokens from `.env`). It serves `qwen3-asr-*`, `whisper-large-v3`, `fun-asr-mlt-nano`, `sensevoice-small` and `paraformer-zh`.

| Model | Host | Hints |
|---|---|---|
| whisper-large-v3-turbo | Mac M4, mlx-whisper fp16 | none, lang |
| whisper-large-v3 | Modal L4, faster-whisper fp16 | none, lang |
| qwen3-asr-0.6b, qwen3-asr-1.7b | Modal L4, fp32 | none |
| fun-asr-mlt-nano | Modal L4 | none |
| sensevoice-small, paraformer-zh, omnilingual-ctc-300m | deli CPU | none |

`seconds_wall` is per-clip inference time on that host, so it compares models only within one host.

Qwen3-ASR output differs between GPU and CPU: on 587 clips run on both, 413 transcripts were identical (fp32 on both). bf16 on GPU was no closer (325 of 482), so the GPU fp32 run is the one kept.
