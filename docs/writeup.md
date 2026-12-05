# CodeSwitch Bench: technical write-up

Paste each `##` section into the matching heading of the submission form. The Reproduce section also belongs in the README.

Numbers come from `results/graded.jsonl` on main: ElevenLabs TTS audio, no language hint, strict scoring unless noted. Before submitting, resolve every bracketed note:
- **[HUMAN – update]**: these numbers come from the partial human set (61 clips; es, id, ko; 13 models). Refresh them.
- **[TEAM – …]**: still needs input from the team.

## What we measure

Whether a speech-to-text model transcribes **the one word a bilingual speaker switches languages on**: "老板 wants the slides by Friday", "Tolong di-remind lagi timnya", "Oye, did you see the email from the client?".

Each clip is graded on a single question: does the transcript contain the switched key phrase, in an accepted written form? We report this as **key-phrase accuracy**, per model, with a 95% interval. Full-clip mixed error rate (character error rate for zh/ja, word error rate otherwise) is reported only as a secondary number.

The switched word is usually the one carrying the meaning: a person, a place, an amount, a dish, a deadline. A transcript can be 90% correct and still lose it, and downstream systems (voice agents, meeting notes, search) inherit that loss.

- 1,250 sentences: Indonesian, Korean, Mandarin, Spanish and Japanese, mixed with English
- 23 models: 14 closed APIs and 9 open-weight models
- 3 audio sources: ElevenLabs TTS, OpenAI TTS, and a human-recorded subset
- Every model is run twice: with no hint, and with the foreign language given as a hint

## Why existing evals miss it

1. **They score the whole clip.** Word error rate averages over every word, and a switched word is 1 of about 9. [PIER](https://github.com/enesyugan/PIER-CodeSwitching-Evaluation) showed the cost: fine-tuning Whisper improved overall WER by 5% while making switched-word errors 39% worse. PIER is a metric, not a benchmark. We make switched-word scoring the headline of a 23-model benchmark, checked by code against a list of accepted spellings. For 21 of our 23 models, the key-phrase error rate is **1.9–3.4× the clip error rate** (all 23: 1.3–3.4×). For example, ElevenLabs Scribe v3 has 26.0% key-phrase error vs 10.8% clip error, and Gemini 3.5 Transcribe 26.7% vs 10.7%. The clip number makes the problem look half as big as it is.
2. **They use synthetic or scripted speech.** The closest benchmark, [CoSE-E](https://arxiv.org/abs/2609.35645) (ServiceNow, 2026; [dataset](https://huggingface.co/datasets/ServiceNow-AI/asr_codeswitched)), covers 1,212 clips of Spanish, French, Canadian French, German and Mandarin mixed with English in HR and IT support conversations. Its best systems score 2–9% WER, but all of its audio is ElevenLabs TTS, so the authors call this a best case. [CS-FLEURS](https://huggingface.co/datasets/byan/cs-fleurs) (Interspeech 2025, 113 language pairs) uses artificially written sentences that are read aloud or synthesized. Real-speech corpora exist ([CS-Dialogue](https://arxiv.org/abs/2502.18913), 104 hours of Mandarin–English; SEAME; ASCEND), but none has been used to compare frontier models; SEAME and ASCEND are mostly used to fine-tune Whisper. We run the same sentences through two TTS engines **and** human recordings. **[HUMAN – update]** On the 61 clips recorded so far, the same 13 models drop from 67.6% key-phrase accuracy on TTS to 32.9% on human speech.
3. **They test the other direction.** Most sets put English words inside a foreign sentence. Our hardest category is the reverse, one foreign word inside an English sentence (1a: 41.1%). The model decides the clip is English and spells the foreign word as English sounds, e.g. Mandarin 预算 → "Yu Xuan", Spanish *Pues* → "Boys". We also test the usual direction (2a, 2b) and full clause switches (3), so all three are compared on the same models.
4. **They cover one language pair at a time, and Indonesian–English has no public benchmark.** CS-Dialogue, SEAME and ASCEND are Mandarin–English; [HiKE](https://arxiv.org/abs/2509.24613) is Korean–English (1,121 clips). We cover five pairs in one benchmark, including Indonesian–English with English roots and Indonesian affixes (`di-remind`, `nge-chat`, `meeting-nya`), which no existing set covers.
5. **They compare few current models.** CoSE-E tests 8 systems, and the real-speech corpora test none of today's frontier models. We run 23 side by side, 14 closed APIs and 9 open-weight models, each with and without a language hint.

## Tasks

Each task is one line of JSONL (`tasks/<lang>.jsonl`, spec in `tasks/SPEC.md`):

```json
{"id": "zh-1a-001", "lang": "zh", "category": "1a", "matrix": "en",
 "text": "老板 wants the slides by Friday morning.",
 "keys": [{"text": "老板",
           "accept": ["老板", "老闆", "laoban", "lao ban", "lǎobǎn", "lǎo bǎn"],
           "accept_translit": [], "gloss": "boss"}],
 "position": "start", "domain": "business", "review": false}
```

- **Five categories, 50 sentences each per language:** 1a English sentence + one foreign word; 1b English sentence + one foreign word with no English equivalent (food, places, titles); 2a foreign sentence + one English word a native speaker would not normally borrow; 2b foreign sentence + a real English loanword, with native affixes where natural; 3 clause switch (two keys).
- **Reference answers:** `accept` lists every correct written form (native script, simplified and traditional, standard romanization with and without tone marks or accents). The English translation is **never** accepted: writing "boss" for 老板 is the failure we measure. `accept_translit` holds katakana and hangul forms of English loanwords, which count only under lenient scoring.
- **Controls built into the design:** `position` (start, middle, end) tests whether early language detection locks the transcript into the wrong language. Category 3 tests clause order (foreign-first vs English-first).
- **Quality checks:** `scripts/validate_tasks.py` enforces the schema, 50 per category, key text appearing word for word in the sentence, no repeated key within a category, and no English gloss inside the accept lists. Sentences were written and reviewed by fluent speakers; uncertain ones are marked `review: true` (47 of 1,250). Each language was validated by a fluent teammate: Joshua Dirga (Japanese, Mandarin, Indonesian), Junghoon Kim (Korean), Chimdi Ejiogu (Spanish).
- **Human subset:** 100 sentences (2 hard + 2 easy per language and category, chosen from TTS results and hand-reviewed: 410 candidates, 78 rejected), recorded by team members and consenting friends.
- **Realistic content:** about 60% of sentences are work talk (meetings, invoices, deadlines), with the rest daily life, food, places and culture.

## Grader

- **Strict (code only, the headline):** normalize case, punctuation, whitespace, tone marks and diacritics, then check whether any `accept` form appears in the transcript. All keys must match. `eval/grade.py`.
- **Lenient (code only):** also accepts `accept_translit`. This matters for Japanese and Korean, where writing an English loanword in katakana or hangul is standard (strict 57.2% → lenient 68.5% overall).
- **Adjudicated (optional, off by default):** a lenient fail can be turned into a pass if Claude Haiku, following a written rubric, finds the key written another valid way **and** quotes the text, which code then checks is in the transcript. New spellings are confirmed by Claude Opus. It can only turn a fail into a pass and moves the overall score by 0.3 points (68.5% → 68.8%).
- **Validation:** Haiku vs an independent Claude Opus pass on 150 rows stratified by language and category: 94% agreement, Cohen's κ = 0.78. **[TEAM – add human-label agreement: two teammates label ~100 rows pass/fail; report code-grader vs human agreement and κ, and human vs human agreement as the ceiling.]**
- **Failure labels:** each strict failure is tagged as phonetic misspelling, translated, dropped, wrong word, partial or other, so results show how models fail as well as how often.
- **Robustness to a single TTS source:** ElevenLabs Scribe could be advantaged on ElevenLabs audio, so every sentence is also synthesized with OpenAI gpt-4o-mini-tts. All models drop on the OpenAI voice, Scribe included (74.0% → 57.0%), so the ElevenLabs ranking is not a self-advantage artifact.

## Results

**Leaderboard (strict, ElevenLabs TTS, no hint, 1,250 clips each):** ElevenLabs Scribe v3 74.0%, Gemini 3.5 Transcribe 73.3%, Azure MAI-Transcribe-2 72.5%, OpenAI gpt-4o-transcribe 71.5%. These four overlap within their 95% intervals and should be read as tied. Best open model: Whisper large-v3, 65.1%. Bottom: Omnilingual CTC 300M, 17.9%. The spread from 74% to 18% shows the tasks separate models.

1. **The switched word fails 2–3× more often than the clip error rate suggests.** Key-phrase error is 1.9–3.4× the clip error rate for 21 of 23 models; the only exceptions are Paraformer-zh and SenseVoice Small, Chinese-focused models whose whole-clip error is already high.
2. **A foreign word inside English is the hardest case.** By category: 1a 41.1%, 2b 53.0%, 2a 53.8%, 1b 55.4%, clause switch 83.0%. Clause switches give the model a whole clause of context; a single inserted word does not.
3. **Models hear the foreign word as English.** The most common failure is a phonetic misspelling (6,768 of the strict fails), usually an English look-alike: Spanish *Pues* → "Boys", *Ya sé* → "Yes", *Monterrey* → "Monterey" (96% of models), Indonesian *rapat* → "report", *arisan* → "a reason". Spanish *Oye* is missed by **every model**. **[Add translated share: 497 fails write the English translation instead, e.g. 전화번호 → "phone number".]**
4. **Telling the model the language barely helps single words.** With the language hint, accuracy rises 1.4 points for 1a (46.0 → 47.4) and falls slightly for 2a, but rises 5.7 points for clause switches (89.6 → 95.3). The hint helps when there is a whole clause in that language; it does not fix one word inside another language.
5. **Position matters inside foreign sentences.** An English word in a foreign sentence is caught 47.0% of the time at the start vs 62.8% at the end (2a).
6. **Scripts and spelling conventions are a large share of the error in Japanese and Korean** (31.4% and 36.8% strict vs 79.2% for Spanish). Lenient scoring separates "wrong word" from "valid but non-standard script".
7. **[HUMAN – update] Human speech is much harder than TTS.** On the same 61 clips and 13 models, accuracy falls from 67.6% (TTS) to 32.9% (human). Every model drops: Gemini 3.5 Transcribe 82.0 → 45.9, ElevenLabs Scribe v3 73.8 → 36.1, Deepgram Nova-3 50.8 → 16.4. Synthetic-only benchmarks like CoSE-E overstate how well models handle code-switching. Because the human subset was chosen from TTS results (hard + easy), compare within each band; see the Human vs TTS page.

## Reproduce

Needs [uv](https://docs.astral.sh/uv/) and Python 3.11+. Every raw transcript is committed in `results/raw/` (one file per model), so regrading the full benchmark needs no API keys and no audio:

```bash
git clone https://github.com/JoshD94/codeswitch-bench && cd codeswitch-bench
uv sync
uv run python scripts/validate_tasks.py   # checks all 1,250 tasks against tasks/SPEC.md
uv run python eval/grade.py               # regrades every transcript, prints the leaderboard
```

`eval/grade.py` writes `results/graded.jsonl` (one row per clip, model, audio source and hint) and `results/summary.json`, and prints strict, lenient, adjudicated accuracy and mixed error rate per model. Strict and lenient grading are deterministic code; adjudicated passes are read from the committed `results/adjudicated.jsonl`.

**How models are accessed.** API models go through the [Vercel AI Gateway](https://vercel.com/ai-gateway) where it offers them: OpenAI gpt-4o-transcribe and gpt-transcribe, Gemini 3.5 Transcribe, AssemblyAI, Azure MAI-Transcribe-2, Mistral Voxtral and xAI Grok STT (one key, `AI_GATEWAY_API_KEY`). Models the gateway doesn't offer are called through each provider's public API: ElevenLabs, Deepgram, Soniox, Speechmatics, Gladia, Google Chirp, Groq and Wispr Flow. Open-weight models (Whisper, Qwen3-ASR, Fun-ASR, Paraformer, SenseVoice, Omnilingual) are downloaded from their public releases and run on Modal GPUs or locally (`open-models/`).

**Re-running models from audio** needs provider keys in `.env` (names in `.env.example`). Runs resume by skipping finished rows, and `--max-cost` caps spending.

```bash
uv run python eval/run_api.py --models gpt-4o-transcribe --langs zh --limit 10   # quick check
uv run python eval/run_api.py                                     # all API models, ElevenLabs voice, no hint + language hint
uv run python eval/run_api.py --sources tts-openai                # second TTS voice
uv run python eval/run_api.py --sources human                     # human recordings (audio pulled with scripts/pull_human.py)
modal run open-models/modal_app.py --model qwen3-asr-1.7b --root . --out results/raw/qwen3-asr-1.7b.jsonl   # open-weight models on Modal
```

**Optional LLM adjudication** (off by default; it can only turn a lenient fail into a pass):

```bash
uv run python eval/adjudicate.py run       # Claude Haiku applies the rubric in eval/rubric.md
uv run python eval/adjudicate.py confirm   # Claude Opus confirms new spellings
uv run python eval/adjudicate.py agree     # Haiku vs Opus agreement (results/agreement.json)
```

**Smaller suite:** `tasks/subsets/mini50.jsonl` is a 50-clip subset that keeps the full ranking (held-out Kendall τ 0.849, mean absolute error 4.2 points over 100 splits of 20 models; see `results/mini_ablation.md`). It is uploaded to the Vals AI platform as a test suite but has not been run there.
