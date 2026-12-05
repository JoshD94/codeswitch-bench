# CodeSwitch Bench findings

Generated 2026-12-05T22:39:15Z by `scripts/analyze.py` (seed 20261205, 2000 bootstrap resamples over sentences). Primary metric: adjudicated key pass rate, ElevenLabs voice, no language hint, the 20 models with all 1,250 sentences, unless a finding says otherwise. Paired comparisons average the per-sentence difference over models and bootstrap over sentences; p-values come from a sign-flip permutation test on those per-sentence differences.

## 1. A foreign word inside an English sentence is the hardest switch

Across 20 models, a foreign word in an English sentence (1a) is transcribed correctly 41% of the time, against 76% for an English word in a foreign sentence (2a), a gap of 35 pts (95% CI 30–39). The gap holds in 5 of 5 languages; it is largest in Japanese (47 pts) and smallest in Spanish (13 pts).

- Number: −35 pts 1a minus 2a (95% CI −39 to −30)
- n: 250 + 250 sentences × 20 models, ElevenLabs voice, no hint
- Survives CI: yes
- Chart idea: Dot plot per language: 1a and 2a pass rates side by side with 95% CI whiskers. Data: `web/public/findings.json`, finding `direction`.
- Example (gpt-4o-transcribe, ko-1a-001): said "회의 starts at three, so please don't be late." → heard "Praise starts at three, so please don't be late."

## 2. Models write the sound of the word in English, they rarely translate it

Of 7,998 failed keys, 78% (95% CI 76%–79%) are phonetic: the model spells English words that sound like the foreign word. Translation into English is only 6% and dropping the word 7%. In clause switches, dropping rises to 39% of Korean failures.

- Number: 78% of failures are phonetic (95% CI 76% to 79%)
- n: 7,998 failed keys over 1214 sentences
- Survives CI: yes
- Chart idea: Horizontal bar of failure-label shares with CI whiskers; optional per-language small multiples. Data: `web/public/findings.json`, finding `phonetic`.
- Example (gpt-4o-transcribe, ja-1a-003): said "The 予算 for Q3 got cut again." → heard "The yozan for Q3 got cut again."

## 3. Real speech scores between the two synthetic voices

On the 101 recorded sentences (one speaker per language), 21 models pass 58% of human clips. The same sentences score 68% with the ElevenLabs voice (10 pts (95% CI 5–16) above human) and 44% with the OpenAI voice (13 pts (95% CI 7–19) below human, paired on the 20 models run on that voice). The ElevenLabs gap is 18 pts on the easy picks and 3 pts on the hard picks (CI crosses zero). The hard picks were chosen where the ElevenLabs voice failed, which biases that half toward ElevenLabs failing (regression to the mean); the easy half and the OpenAI voice, which played no part in picking, are the cleaner comparisons. Model order on human clips tracks the ElevenLabs order (Kendall τ 0.83, 95% CI 0.66–0.85).

- Number: +10 pts ElevenLabs minus human (95% CI +5 to +16)
- n: 101 sentences (50 easy, 50 hard) × 21 models, one speaker per language, no hint
- Survives CI: yes
- Chart idea: Dumbbell per model: human vs ElevenLabs vs OpenAI voice on the same sentences, split easy/hard. Data: `web/public/findings.json`, finding `human`.
- Example (gpt-4o-transcribe, es-1b-014): said "We should cater chiles en nogada for the client dinner." → heard "We should give the students en nogada on the client dinner."

## 4. The OpenAI voice is harder for almost every model, and the ranking barely moves

The same 1,250 sentences read by OpenAI's voice score 19 pts (95% CI 17–21) lower than ElevenLabs' voice. 19 of 20 models drop with a CI clear of zero, by 2 to 25 pts, and the model order stays close (Kendall τ 0.86, 95% CI 0.80–0.91). ElevenLabs Scribe gets no home advantage on ElevenLabs audio: its drop differs from the other models' by +1.5 pts (95% CI −0.5 to +3.5). OpenAI's own models gain none on the OpenAI voice either: they drop 4.5 pts (95% CI 2.7–6.3) more than the rest.

- Number: +19 pts ElevenLabs minus OpenAI voice (95% CI +17 to +21)
- n: 1,250 sentences × 20 models, paired
- Survives CI: yes
- Chart idea: Difference bars per model (ElevenLabs minus OpenAI voice) with CIs, all right of zero. Data: `web/public/findings.json`, finding `voice`.

## 5. In Japanese and Korean, most English-word misses are the word written in katakana or hangul

For English words in Japanese sentences, strict grading passes 11%; counting katakana spellings like アンブレラ raises it to 79%. Korean goes from 10% to 75%. In Mandarin, Spanish and Indonesian the grading level moves scores by under 2 pts, so spelling convention is a Japanese and Korean question.

- Number: +68 pts Japanese 2a+2b, native script counted
- n: 2,000 Japanese and 2,000 Korean model×sentence rows (2a, 2b)
- Survives CI: yes
- Chart idea: Paired dots per language: strict vs adjudicated pass rate; only ja/ko move. Data: `web/public/findings.json`, finding `script`.
- Example (gpt-4o-transcribe, ja-2a-001): said "Umbrella 持ってくるの忘れちゃった。" → heard "アンブレラ持ってくるの忘れちゃった。"

## 6. Untranslatable words survive better than ordinary ones

Dishes, places and cultural terms with no English equivalent (1b) pass 56% against 41% for ordinary foreign words with a common translation (1a): +15 pts (95% CI +10 to +20). The CI clears zero in 5 of 5 languages; Korean shows the largest gap (+26 pts). Names like 三里屯 still fail phonetically.

- Number: +15 pts 1b minus 1a (95% CI +10 to +20)
- n: 250 + 250 sentences × 20 models
- Survives CI: yes
- Chart idea: Difference bars per language (1b minus 1a) with CIs. Data: `web/public/findings.json`, finding `untranslatable`.
- Example (gpt-4o-transcribe, zh-1b-039): said "Let's grab drinks in 三里屯 after the client dinner." → heard "Let's grab drinks in Sannytown after the client dinner."

## 7. Borrowed business English is easier than random English, in Korean and Japanese

Loanwords such as meeting, deadline or KPI (2b) pass 85% against 76% for English words a speaker would not usually borrow (2a): +9 pts (95% CI +6 to +13). The gain comes from Korean (+23 pts) and Japanese (+19 pts); Indonesian, Mandarin, Spanish show no clear difference. Indonesian affixed forms (di-brief, meeting-nya) score 72% against 84% for bare words, a gap inside the noise (n=10 bare).

- Number: +9 pts 2b minus 2a (95% CI +6 to +13)
- n: 250 + 250 sentences × 20 models
- Survives CI: yes
- Chart idea: Difference bars per language (2b minus 2a) with CIs; ko/ja clear zero. Data: `web/public/findings.json`, finding `loanword`.
- Example (qwen3-asr-1.7b, id-2b-034): said "Gue di-brief dulu sama manajer sebelum ketemu klien." → heard "Gedi brief dulu sama manajer sebelum ketemu klien."

## 8. A language hint mostly helps clause switches and a few models

Sending the language with the audio changes the overall pass rate by +1.5 pts (95% CI +1.1 to +1.8) across 15 models. Clause switches gain +6.0 pts (95% CI +5.0 to +6.9); single-word categories move by at most 0.8 pts. The hint for 1a and 1b names English only, and it neither helps nor hurts the foreign word on average. A few models react strongly: Google Chirp 3 gains +14 pts on English-frame sentences and AssemblyAI +9 pts on foreign-frame sentences.

- Number: +6.0 pts Clause switch, hint minus none (95% CI +5.0 to +6.9)
- n: 1,250 sentences × 15 models, paired
- Survives CI: yes
- Chart idea: Difference bars per category (hint minus no hint) with CIs; clause switch stands out. Data: `web/public/findings.json`, finding `hint`.
- Example (gpt-4o-transcribe, es-1a-029): said "I told the cliente we'd have a draft by Monday." → heard "I told the client we'd have a draft by Monday."

## 9. The best open model trails the best closed API by 7 points

ElevenLabs Scribe v3 passes 86% and the best open model, Whisper large-v3, 78%: +7.3 pts (95% CI +5.3 to +9.4). In Mandarin the gap closes (Paraformer 2 pts behind, CI crosses zero). Price and accuracy are unrelated across the 12 priced APIs (Spearman ρ −0.22, exploratory): Azure MAI-Transcribe-2 costs $0.10 per hour and is within CI of first, while the most expensive, Google Chirp 3 at $0.96, places mid-table.

- Number: +7.3 pts Best closed minus best open (95% CI +5.3 to +9.4)
- n: 1,250 sentences, 20 models
- Survives CI: yes
- Chart idea: Price (x, log $/h) vs pass rate (y) scatter, open models at x=0 or a separate strip, CI whiskers. Data: `web/public/findings.json`, finding `open`.

## 10. Wispr Flow lands mid-table on the clips it was run on

On 758 shared clips, Wispr Flow passes 61%. 4 APIs beat it with a CI clear of zero, led by Azure MAI-Transcribe-2 (71%, −10 pts for Wispr). It falls from 63% on the ElevenLabs voice to 48% on the OpenAI voice, the same direction as every API. On the 101 human clips it passes 72%, rank 5 of 13; no API beats it there with a CI clear of zero (best: OpenAI gpt-4o-transcribe, 77%).

- Number: 61% Wispr Flow pass rate
- n: 758 clips (ElevenLabs + OpenAI voices), paired with each API
- Survives CI: yes
- Chart idea: Difference bars: Wispr Flow minus each API on the same clips. Data: `web/public/findings.json`, finding `wispr`.
- Example (wispr-flow, es-1a-001): said "Oye, did you see the email from the client?" → heard "Oi! Did you see the email from the client?"

## 11. Where the switched word sits makes no measurable difference (exploratory)

Keys at the start pass 66%, in the middle 69% and at the end 67% (1a, 2a, 2b). Start versus end: −0.9 pts (95% CI −6.3 to +4.4). Clause order in switches is also within noise (−2.3 pts (95% CI −5.4 to +0.8), foreign-first minus English-first).

- Number: −0.9 pts Start minus end (95% CI −6.3 to +4.4)
- n: 289 / 252 / 209 sentences × 20 models
- Survives CI: no
- Chart idea: Three dots (start/middle/end) with overlapping CIs. Data: `web/public/findings.json`, finding `position`.

## Caveats

- Data snapshot: 76,932 graded rows. Human audio is one speaker per language on 101 sentences (the 100-sentence subset plus one kept from an earlier round); those sentences were picked as easy or hard from ElevenLabs-voice results, so human comparisons are split by band.
- TTS rows use two synthetic voices; real speech scores between them (finding 3), so absolute TTS pass rates depend on the voice.
- Adjudicated grades come from an LLM judge with code guardrails; Haiku vs Opus agreement on a 150-row sample is kappa 0.78 before the consensus rule (`results/agreement.json`).
- The model panel includes language-specific open models (Paraformer is Mandarin-only, SenseVoice covers zh/en/ja/ko), which pull down open-model averages; finding 9 compares best-to-best for that reason.
- Wispr Flow is a consumer app run on a subset; its numbers are paired only with the same clips.

