# CodeSwitch Bench: report

Frontier AI Evals Hackathon at Cornell, Voice track, 5 December 2026.
Joshua Dirga, Enzo Hiu, Chimdi Ejiogu, Junghoon Kim.
Site: [codeswitch-bench.pages.dev](https://codeswitch-bench.pages.dev) · Recorder: [codeswitch-recorder.pages.dev](https://codeswitch-recorder.pages.dev)

Numbers below come from `results/summary.json`, `results/findings.md`, `results/agreement.json` and `results/mini_ablation.md` on `main` at the time of writing (snapshot: commit 0948296, 2026-12-05 17:14 -0500).

## Problem

Bilingual speakers switch languages mid-sentence, and the switched word often carries the meaning: a dish, a boss, a deadline. A transcript can be 90% right by word error rate and still lose that word. CodeSwitch Bench asks one question per clip: did the model write the switched word correctly?

## What is new

Prior work: [CoSE-E](https://arxiv.org/abs/2609.35645) (enterprise code-switching, synthetic audio), [CS-FLEURS](https://huggingface.co/datasets/byan/cs-fleurs) (113 pairs, read or generated speech), [CS-Dialogue](https://arxiv.org/abs/2502.18913) (Mandarin–English conversation), [HiKE](https://arxiv.org/abs/2509.24613) (Korean–English) and [PIER](https://github.com/enesyugan/PIER-CodeSwitching-Evaluation) (a switched-word error metric). To our knowledge CodeSwitch Bench is the first to combine:

- a pass/fail check on the switched word with explicit accepted spellings per key;
- one 5-category design across five language pairs, separating random switches (1a, 2a) from natural borrowing (1b, 2b) and clause switches (3);
- Indonesian affixed loanwords (`di-follow up`, `meeting-nya`);
- a labelled failure type for every miss;
- 22 current systems on the same clips, including open models and a consumer dictation app.

## Task design and review

Five pairs with English (Indonesian, Korean, Mandarin, Spanish, Japanese) × five categories × 50 sentences = 1,250 tasks (`tasks/<lang>.jsonl`, spec in `tasks/SPEC.md`).

| Cat | Definition | Example (key in bold) |
|---|---|---|
| 1a | English sentence, one ordinary foreign word | **老板** wants the slides by Friday morning. |
| 1b | English sentence, one foreign word with no English equivalent | **小笼包** from that spot in Flushing hit different. |
| 2a | Foreign sentence, one English word a native would not usually borrow | **Tomorrow** 我们要去见客户。 |
| 2b | Foreign sentence, one real English loanword, with native affixes | Tolong **di-follow up** lagi ya ke klien yang kemarin. |
| 3 | One clause in each language; two keys from the foreign clause | Si el **cliente** no **paga** a tiempo, we're pausing the project. |

Each key lists every accepted spelling (native script, simplified and traditional Chinese, romanizations with and without tone marks) and never the English translation, because translating is one of the failures being measured. `scripts/validate_tasks.py` checks ids, counts, fields and that each key appears verbatim in its sentence: 1,250 rows, 0 errors, 46 flagged for native-speaker review.

Chimdi Ejiogu reviewed the Spanish set and proposed 29 changes (content words in place of sentence-initial interjections in 1a, more end positions in 2b, harder keys). 25 were applied. Four were reverted: three because the results showed those items already separate models, one because it was in the human recording set. The changed sentences were re-synthesized and re-run.

49 tasks are failed by every model. Hand review found most of these are TTS or key artifacts (the voice mispronounces 報連相, swallows a syllable of 服务器, or Monterrey and Monterey sound identical). They stay in the full 1,250 score and are excluded from the human recording set and the mini-benchmark (`tasks/subsets/human_subset_hard50.json`, `results/mini_ablation.md`).

## Audio

| Source | How | Clips |
|---|---|---|
| ElevenLabs voice (`tts`) | `eleven_v4`, voices Sarah and Eric alternating | 1,250 |
| OpenAI voice (`tts-openai`) | `openai/tts-1-hd` through the Vercel AI Gateway, voices coral and ash, paired to the ElevenLabs voice per clip | 1,250 |
| Human (`human`) | Phone recorder; 2 hard + 2 easy sentences per language × category, one speaker per language | 101 graded |

Hard and easy were picked from ElevenLabs-voice results (fail-count bands over 21 models) and every pick was hand-reviewed (`tasks/subsets/human_subset_review.md`). The recorder lets the speaker play the AI voice before recording, so some human clips may be primed by the TTS pronunciation.

## Models and how they were run

- Vercel AI Gateway: gpt-transcribe, gpt-4o-transcribe, Gemini 3.5 Transcribe, AssemblyAI 3.7, MAI-Transcribe-2, Voxtral Mini Transcribe 3, Grok STT (`eval/run_api.py`).
- Direct APIs: ElevenLabs Scribe v3, Deepgram Nova-3, Soniox, Speechmatics Melia-1, Gladia Solaria-1, Google Chirp 3 (`eval/run_api.py`, `eval/adapters_extra.py`).
- Open models on a Modal L4 GPU or locally: Whisper large-v3 and large-v3-turbo, Qwen3-ASR 0.6B and 1.7B, Fun-ASR-MLT-Nano, Paraformer-zh, SenseVoice Small, Omnilingual CTC 300M (`open-models/`).
- Wispr Flow, a consumer dictation app, on subsets: audio played into it through a virtual microphone.

Each clip runs with hint `none` (no language sent) and, where the API takes one, hint `lang`. The hint is not uniform across APIs, which limits the hint comparison: gpt-transcribe, Soniox, Speechmatics, Gladia and Chirp 3 receive both languages; MAI-Transcribe-2 takes one locale; the rest, ElevenLabs and Deepgram included, receive the sentence's main language (English for 1a/1b, the task language for 2a/2b/3). Gemini accepted no language option through the gateway, so it has only `none`.

## Grading

1. **Strict / lenient.** Both sides are normalized (NFKC, casefold, punctuation, spacing, traditional to simplified). A key passes on an `accept` form (strict), or also on `accept_translit` (lenient: mainly katakana or hangul loanwords such as 미팅). A clip passes when all its keys pass.
2. **Adjudicated.** Every lenient failure goes to Claude Haiku 5.5 with `eval/rubric.md`, which allows only formatting differences and labels each failure (phonetic, translated, wrong_word, partial, dropped, other). A PASS must quote an exact transcript substring; a PASS on a spelling missing from the accept list needs Claude Opus 5.5 to confirm it.
3. **Agreement.** On a stratified 150-row sample, Haiku after guardrails agrees with an independent Opus pass on 94.0% of verdicts (Cohen's κ 0.78; `results/agreement.json`). Agreement with human raters is not measured.
4. **Secondary.** Mixed error rate (CER over CJK, kana and hangul plus WER over Latin words). Pass rates carry 95% bootstrap intervals over sentences.

Across 78,953 graded rows, pass rates are 53.8% strict, 63.7% lenient and 63.9% adjudicated: 184 of 28,661 lenient failures became passes. The code grader carries the score; the adjudicator mainly adds failure labels.

## Results

### Leaderboard

No language hint. Strict pass rate with 95% CI; "adj." is the adjudicated pass rate. $/hour is a list-price estimate from `results/summary.json` where we have one.

| # | Model | ElevenLabs voice: strict (95% CI) | adj. | OpenAI voice: strict (95% CI) | adj. | $/audio hour |
|---|---|---|---|---|---|---|
| 1 | ElevenLabs Scribe v3 | 74.0 (71.7–76.5) | 85.7 | 57.0 (54.2–59.8) | 65.3 | 0.22 |
| 2 | Gemini 3.5 Transcribe | 73.3 (70.9–75.8) | 83.3 | 57.5 (54.7–60.3) | 62.6 | 0.34 |
| 3 | MAI-Transcribe-2 | 72.5 (70.1–75.0) | 85.3 | 57.3 (54.6–60.1) | 65.6 | 0.10 |
| 4 | gpt-4o-transcribe | 71.5 (69.2–74.2) | 84.9 | 49.6 (46.8–52.4) | 59.8 | 0.36 |
| 5 | gpt-transcribe | 67.5 (65.0–70.2) | 80.4 | 49.7 (47.1–52.6) | 59.5 | 0.27 |
| 6 | Soniox (async) | 67.5 (64.8–70.0) | 80.2 | 54.0 (51.1–56.6) (n=1206) | 62.5 | — |
| 7 | Whisper large-v3 (open) | 65.1 (62.5–67.8) | 78.4 | 44.9 (42.0–47.7) | 53.2 | — |
| 8 | Voxtral Mini Transcribe 3 | 64.6 (62.0–67.4) | 78.3 | 48.6 (45.8–51.4) | 57.7 | 0.21 |
| 9 | Google Chirp 3 | 62.9 (60.2–65.5) | 75.8 | 47.3 (44.8–50.3) | 57.9 | — |
| 10 | Whisper large-v3-turbo (open) | 62.0 (59.4–64.9) | 74.8 | 43.2 (40.6–46.0) | 51.0 | — |
| 11 | Gladia Solaria-1 | 61.5 (59.0–64.3) | 74.6 | 41.9 (39.2–44.6) | 49.1 | — |
| 12 | AssemblyAI 3.7 | 61.4 (59.0–64.1) | 74.3 | 48.1 (45.4–51.0) | 57.2 | 0.21 |
| 13 | Grok STT | 60.3 (57.5–63.1) | 72.9 | 46.2 (43.5–49.1) | 54.6 | 0.10 |
| 14 | Speechmatics Melia-1 | 58.0 (55.4–60.6) | 71.2 | 40.9 (38.2–43.7) | 47.7 | — |
| 15 | Qwen3-ASR 1.7B (open) | 54.8 (52.2–57.5) | 66.0 | 37.9 (35.3–40.9) | 44.9 | — |
| 16 | Fun-ASR-MLT-Nano (open) | 51.8 (49.1–54.5) | 63.0 | 37.7 (35.0–40.5) | 43.8 | — |
| 17 | Deepgram Nova-3 | 51.7 (49.0–54.6) | 63.3 | 35.9 (33.4–38.6) | 42.2 | 0.33 |
| 18 | Qwen3-ASR 0.6B (open) | 48.4 (45.6–51.1) | 58.2 | 34.7 (32.2–37.3) | 39.3 | — |
| 19 | Wispr Flow | 43.5 (38.9–48.2) (n=409) | 63.3 | 41.5 (35.0–48.5) (n=200) | 48.0 | — |
| 20 | Paraformer-zh (open) | 28.0 (25.5–30.5) | 28.6 | 25.1 (22.6–27.6) | 25.2 | — |
| 21 | SenseVoice Small (open) | 27.3 (24.8–29.7) | 38.0 | 21.0 (19.0–23.2) | 23.8 | — |
| 22 | Omnilingual CTC 300M (open) | 17.9 (15.9–20.1) | 23.4 | 15.6 (13.6–17.5) | 16.7 | — |

The top four are within each other's intervals on the ElevenLabs voice. Rows marked with n cover a subset (Wispr Flow's ElevenLabs-voice clips skew hard), so compare them only on shared clips. On the OpenAI voice all 20 models with paired coverage drop, by 3 to 25 adjudicated points (19 pts on average, 95% CI 18–21), and the order barely moves (Kendall τ 0.86, 95% CI 0.80–0.91). ElevenLabs Scribe shows no home advantage on ElevenLabs audio: its drop differs from the other models' by +1.3 pts (95% CI −0.7 to +3.3).

### Human vs TTS

On the 101 recorded sentences, the same 21 models, no hint, adjudicated:

| Audio | Rows | Strict | Adjudicated (95% CI) |
|---|---|---|---|
| Human | 2121 | 51.4 | 57.9 (55.7–60.0) |
| ElevenLabs voice | 2121 | 57.1 | 68.4 (66.4–70.3) |
| OpenAI voice | 2115 | 38.9 | 44.9 (42.9–47.0) |

Languages with graded human clips: es, id, ja, ko, zh. Rows are model × sentence pairs; the interval resamples rows, so it is narrower than one that resamples sentences.

Real speech lands between the two synthetic voices: 10 pts (95% CI 5–16) below the ElevenLabs voice and 13 pts (95% CI 7–19) above the OpenAI voice (`results/findings.md`, finding 3, intervals over sentences). The ElevenLabs gap is 18 pts on the easy picks and 3 pts on the hard picks (CI crosses zero). The hard picks were chosen where the ElevenLabs voice failed, which biases that half toward ElevenLabs failing, so the easy half and the OpenAI voice are the cleaner comparisons. Model order on human clips tracks the ElevenLabs order (Kendall τ 0.83).

### Language hint

Across 15 models, sending the language changes the overall pass rate by +1.5 pts (95% CI +1.1 to +1.8; `results/findings.md`, finding 8). Clause switches gain +6.0 pts; single-word categories move under 1 pt. Per model on the ElevenLabs voice, adjudicated, hint minus none: Google Chirp 3 +6.5 pts (95% CI +5.0 to +8.1), Soniox +5.5 pts (95% CI +4.2 to +6.8), gpt-transcribe +2.2 pts (95% CI +1.1 to +3.3) (all three get both languages); AssemblyAI +5.4 pts (95% CI +4.2 to +6.8) (main language only); ElevenLabs Scribe -0.7 pts (95% CI -1.6 to +0.2), Deepgram -1.6 pts (95% CI -4.2 to +1.1). For 1a and 1b the main language is English, so most models are never told the foreign word's language; gains do not follow the request type (AssemblyAI gains about as much from the main language alone as Chirp 3 does from both), so the hint effect is reported per model.

## Findings

From `results/findings.md` (20 models, ElevenLabs voice, no hint, adjudicated, 95% CIs bootstrapped over sentences):

1. **A foreign word inside an English sentence is the hardest switch.** 1a passes 41% against 76% for 2a: −35 pts (95% CI −39 to −30), in all five languages; largest in Japanese (47 pts).
2. **Models write the sound, they rarely translate.** 78% of failed keys are phonetic (95% CI 76–79%): 회의 → "Praise", 予算 → "yozan". Translation is 6%, dropping 7%.
3. **Real speech scores between the two synthetic voices.** Human clips pass 58% against 68% for the ElevenLabs voice (+10 pts, 95% CI 5–16) and 44% for the OpenAI voice (13 pts below human, 95% CI 7–19), 21 models on 101 sentences.
4. **Japanese and Korean loanwords are a spelling question.** Strict grading passes 11% of English words in Japanese sentences; counting katakana raises it to 79%. Korean goes from 10% to 75%. Other languages move under 2 pts.
5. **Untranslatable words survive better than ordinary ones.** 1b beats 1a by +15 pts (95% CI +10 to +20); Korean shows the largest gap (+26 pts).
6. **Borrowed business English is easier than random English** in Korean (+23 pts) and Japanese (+19 pts); overall 2b beats 2a by +9 pts (95% CI +6 to +13).
7. **Best open vs best closed.** Whisper large-v3 trails ElevenLabs Scribe v3 by 7.3 pts (95% CI 5.3–9.4). Price does not track accuracy across 12 priced APIs (Spearman ρ −0.22, exploratory): MAI-Transcribe-2 is within CI of first at about $0.10/hour.
8. **Wispr Flow lands mid-table on synthetic audio and near the top on human speech.** On 710 shared synthetic clips it passes 60% and four APIs beat it with a CI clear of zero. On the 101 human clips it passes 72%, rank 5 of 13, and no API beats it with a CI clear of zero (best: gpt-4o-transcribe, 77%).

Key position (start, middle, end) makes no measurable difference (start minus end −0.9 pts, 95% CI −6.3 to +4.4).

## Mini-benchmark (Mini-50)

`tasks/subsets/mini50.jsonl` is a 50-clip subset (2 per language × category) for quick runs. The pool excludes 178 tasks that fewer than 3 models pass, plus 12 hand-review swaps for TTS or key faults. Selection uses the 20 models with all 1,250 tasks graded (Groq excluded; rerunning without it changed 39 of the 50 items). Four selection methods were compared on 100 random half-splits of the 20 models: pick on one half, score on the other. The chosen greedy method keeps the ranking (held-out Kendall τ 0.849, 95% range 0.674–0.989) with the lowest error (MAE 4.2 pts, range 2.2–6.3); stratified random over 1,000 seeds gets τ 0.838 and MAE 5.7. On all 20 models the final set has τ 0.989 and MAE 2.0 pts against the full benchmark (in-sample, optimistic). Details: `results/mini_ablation.md`.

The Mini-50 is uploaded to the Vals AI platform as a test suite (`mini50/vals_suite.json`, `mini50/vals_import.zip`). It has not been run there yet, because a run needs a provider key, so no Vals scores are reported.

## Limitations

- Most graded audio is synthetic. Human audio is one speaker per language, 101 sentences, and the speakers could hear the AI voice first; the hard half of the human set was picked from ElevenLabs-voice failures.
- Some all-fail tasks reflect TTS pronunciation faults; they remain in the full score.
- The language hint differs by API (see above), so hint effects are per model and not strictly comparable.
- Soniox and Wispr Flow have partial coverage on some sources. A Groq adapter (Whisper large-v3-turbo on Groq, in `eval/adapters_extra.py`) exists but was not run to completion because of rate limits; it is excluded, and the same model runs self-hosted.
- The adjudicator is an LLM with code guardrails; human agreement is not measured.
- Spanish is the easiest language and separates models least.

## Reproduce

```
uv sync
uv run python scripts/validate_tasks.py
uv run python eval/run_api.py                   # API models, ElevenLabs voice, hint none + lang
uv run python eval/run_api.py --sources human   # human recordings
uv run python eval/grade.py                     # results/graded.jsonl + results/summary.json
uv run python eval/adjudicate.py run            # Haiku adjudication
uv run python eval/adjudicate.py confirm        # Opus confirmation of spelling-gap passes
uv run python eval/adjudicate.py agree          # Haiku vs Opus agreement
modal run open-models/modal_app.py --model qwen3-asr-1.7b --root . --out results/raw/qwen3-asr-1.7b.jsonl
```

API keys go in `.env` (names in `.env.example`). Runs resume by skipping finished rows.
