# Human vs AI voice

100 human recordings of the 100-task human subset (Indonesian 20, Korean 20, Mandarin 20, Spanish 20, Japanese 20), one speaker per language (Spanish: Chimdi, Indonesian: Joshua, Japanese: Joshua, Korean: Junghoon, Mandarin: Joshua). Every model transcribed the same clips that it had already transcribed as ElevenLabs TTS (all models) and OpenAI TTS (API models). Pass = adjudicated grade (lenient match, plus Haiku adjudication of lenient fails), no language hint, unless a column says otherwise. Clips under 15 KB, under 1 s or silent were rejected; none of the final takes were.

## Per model, same task ids

| Model | n | Human | ElevenLabs TTS | OpenAI TTS | Human − ElevenLabs (95% CI) | Human strict | ElevenLabs strict | Human, lang hint | ElevenLabs, lang hint |
|---|---|---|---|---|---|---|---|---|---|
| OpenAI gpt-4o-transcribe | 100 | 78% | 89% | 60% | -11 pts (-22 to -1) | 65% | 76% | 76% | 91% |
| Azure MAI-Transcribe-2 | 100 | 77% | 88% | 62% | -11 pts (-20 to -2) | 69% | 75% | 78% | 88% |
| Gemini 3.5 Transcribe | 100 | 76% | 91% | 63% | -15 pts (-25 to -6) | 73% | 81% | – | – |
| ElevenLabs Scribe v3 | 100 | 75% | 89% | 67% | -14 pts (-23 to -5) | 68% | 77% | 75% | 87% |
| OpenAI gpt-transcribe | 100 | 71% | 85% | 57% | -14 pts (-23 to -5) | 60% | 73% | 75% | 88% |
| Google Chirp 3 | 100 | 71% | 80% | 51% | -9 pts (-18 to +0) | 62% | 68% | 80% | 90% |
| Mistral Voxtral Mini Transcribe | 100 | 69% | 82% | 51% | -13 pts (-23 to -3) | 59% | 67% | 70% | 82% |
| Soniox stt-async-v6 | 100 | 69% | 82% | 59% | -13 pts (-23 to -3) | 60% | 69% | 78% | 88% |
| Wispr Flow | 39 | 67% | 77% | 62% | -10 pts (-26 to +3) | 54% | 59% | – | – |
| Whisper large-v3 | 100 | 66% | 81% | 53% | -15 pts (-26 to -4) | 58% | 65% | 67% | 82% |
| Speechmatics Melia-1 | 100 | 65% | 68% | 40% | -3 pts (-14 to +8) | 55% | 54% | 66% | 68% |
| Whisper large-v3-turbo | 100 | 65% | 74% | 44% | -9 pts (-21 to +2) | 58% | 60% | 68% | 77% |
| AssemblyAI Universal 3.7 | 100 | 59% | 80% | 55% | -21 pts (-30 to -13) | 51% | 66% | 63% | 84% |
| Gladia Solaria-1 | 100 | 59% | 75% | 40% | -16 pts (-28 to -4) | 51% | 60% | 56% | 73% |
| xAI Grok STT | 100 | 58% | 75% | 44% | -17 pts (-28 to -6) | 52% | 61% | 60% | 77% |
| Qwen3-ASR 1.7B | 100 | 57% | 66% | 40% | -9 pts (-20 to +1) | 53% | 57% | 59% | 72% |
| Deepgram Nova-3 | 100 | 50% | 57% | 38% | -7 pts (-18 to +4) | 42% | 44% | 50% | 59% |
| Qwen3-ASR 0.6B | 100 | 48% | 53% | 35% | -5 pts (-17 to +7) | 46% | 45% | 49% | 57% |
| Fun-ASR-MLT-Nano | 100 | 44% | 59% | 44% | -15 pts (-25 to -5) | 41% | 50% | – | – |
| SenseVoice Small | 100 | 30% | 36% | 20% | -6 pts (-15 to +3) | 28% | 25% | – | – |
| Paraformer-zh | 100 | 23% | 23% | 18% | +0 pts (-10 to +10) | 22% | 23% | – | – |
| Omnilingual CTC 300M | 100 | 18% | 17% | 12% | +1 pts (-7 to +8) | 17% | 15% | – | – |

## Pooled over models

All 22 models (open models have no OpenAI TTS run), and the 22 API models that have all three voices.

| Slice | Human | ElevenLabs TTS | OpenAI TTS (API models) | Human, API models | ElevenLabs, API models |
|---|---|---|---|---|---|
| All | 59% | 69% | 46% | 59% | 69% |
| Hard (picked on ElevenLabs TTS) | 51% | 54% | 37% | 51% | 54% |
| Easy (picked on ElevenLabs TTS) | 67% | 84% | 54% | 67% | 84% |
| Indonesian (Joshua) | 78% | 66% | 51% | 78% | 66% |
| Korean (Junghoon) | 62% | 68% | 45% | 62% | 68% |
| Mandarin (Joshua) | 50% | 75% | 41% | 50% | 75% |
| Spanish (Chimdi) | 45% | 72% | 49% | 45% | 72% |
| Japanese (Joshua) | 60% | 65% | 41% | 60% | 65% |
| 1a: native word in English | 41% | 51% | 14% | 41% | 51% |
| 1b: native phrase in English | 52% | 63% | 33% | 52% | 63% |
| 2a: English word in native | 65% | 73% | 66% | 65% | 73% |
| 2b: English phrase in native | 63% | 79% | 57% | 63% | 79% |
| 3: clause switch | 74% | 79% | 57% | 74% | 79% |

## Hard vs easy

Hard and easy were picked from how many models failed the ElevenLabs TTS clip, so the ElevenLabs column is biased by construction: hard tasks look harder, and easy tasks easier, on that one recording than they really are. Any other recording of the same sentence regresses toward the middle, human or not.

| Pool | Difficulty | Human | ElevenLabs TTS | OpenAI TTS | Human − ElevenLabs | OpenAI − ElevenLabs | Human − OpenAI |
|---|---|---|---|---|---|---|---|
| 22 API models | hard | 51% | 54% | 37% | -3 pts | -17 pts | +15 pts |
| 22 API models | easy | 67% | 84% | 54% | -17 pts | -30 pts | +13 pts |
| all 22 models | hard | 51% | 54% | – | -3 pts | – | – |
| all 22 models | easy | 67% | 84% | – | -17 pts | – | – |

Against ElevenLabs the human clips lose 17 points on easy tasks but only 3 on hard ones (API models). OpenAI TTS, which is also AI, shows the same shape (-30 easy, -17 hard), so most of that asymmetry is regression to the mean from how the tasks were picked, not something about human speech. OpenAI TTS was not used to pick tasks, so Human − OpenAI is the cleaner human-vs-AI comparison: +15 points on hard and +13 on easy.

| Model | Hard: Human | Hard: ElevenLabs | Hard: OpenAI | Easy: Human | Easy: ElevenLabs | Easy: OpenAI |
|---|---|---|---|---|---|---|
| OpenAI gpt-4o-transcribe | 72% | 80% | 54% | 84% | 98% | 66% |
| Azure MAI-Transcribe-2 | 70% | 80% | 56% | 84% | 96% | 68% |
| Gemini 3.5 Transcribe | 70% | 84% | 54% | 82% | 98% | 72% |
| ElevenLabs Scribe v3 | 66% | 78% | 60% | 84% | 100% | 74% |
| OpenAI gpt-transcribe | 62% | 76% | 50% | 80% | 94% | 64% |
| Google Chirp 3 | 64% | 68% | 40% | 78% | 92% | 62% |
| Mistral Voxtral Mini Transcribe | 58% | 66% | 40% | 80% | 98% | 62% |
| Soniox stt-async-v6 | 64% | 72% | 53% | 74% | 92% | 65% |
| Wispr Flow | 63% | 68% | 55% | 70% | 85% | 70% |
| Whisper large-v3 | 58% | 64% | 42% | 74% | 98% | 64% |
| Speechmatics Melia-1 | 58% | 46% | 32% | 72% | 90% | 48% |
| Whisper large-v3-turbo | 58% | 50% | 38% | 72% | 98% | 50% |
| AssemblyAI Universal 3.7 | 48% | 68% | 46% | 70% | 92% | 64% |
| Gladia Solaria-1 | 50% | 52% | 32% | 68% | 98% | 48% |
| xAI Grok STT | 48% | 60% | 36% | 68% | 90% | 52% |
| Qwen3-ASR 1.7B | 48% | 46% | 28% | 66% | 86% | 52% |
| Deepgram Nova-3 | 44% | 38% | 28% | 56% | 76% | 48% |
| Qwen3-ASR 0.6B | 36% | 28% | 24% | 60% | 78% | 46% |
| Fun-ASR-MLT-Nano | 34% | 34% | 28% | 54% | 84% | 60% |
| SenseVoice Small | 18% | 16% | 12% | 42% | 56% | 28% |
| Paraformer-zh | 24% | 22% | 12% | 22% | 24% | 24% |
| Omnilingual CTC 300M | 12% | 6% | 6% | 24% | 28% | 18% |

## Where human and TTS diverge

Tasks with the largest gap between the number of models passing the human clip and the ElevenLabs clip (no hint, adjudicated).

### zh-1a-040 (Mandarin, 1a, easy)

Sentence: Hold on, let me check my 日历.  
Key: 日历  
Models passing: human 0/22, ElevenLabs 18/22, OpenAI 0/22

| Model | Human transcript | ElevenLabs transcript |
|---|---|---|
| OpenAI gpt-4o-transcribe | ✗ Hold on, let me check my diary. | ✓ Hold on, let me check my 日历. |
| Azure MAI-Transcribe-2 | ✗ Hold on, let me check my hourly. | ✓ Hold on, let me check my 日历. |
| Gemini 3.5 Transcribe | ✗ Hold on, let me check my early. | ✓ Hold on, let me check my 日历. |

### es-1b-043 (Spanish, 1b, easy)

Sentence: Ask the licenciado to review the contract first.  
Key: licenciado  
Models passing: human 3/22, ElevenLabs 19/22, OpenAI 19/22

| Model | Human transcript | ElevenLabs transcript |
|---|---|---|
| OpenAI gpt-4o-transcribe | ✗ Asto vise diálogo tu reviu de pani primers. | ✓ Ask the licenciado to review the contract first. |
| Azure MAI-Transcribe-2 | ✗ Ask the Lisa Viano to review the country first. | ✓ Ask the licenciado to review the contract first. |
| Gemini 3.5 Transcribe | ✗ I still need some dialogue to review the script first. | ✓ Ask the licenciado to review the contract first. |

### es-2b-037 (Spanish, 2b, hard)

Sentence: Necesito que me forwardees el correo del cliente.  
Key: forwardees  
Models passing: human 0/22, ElevenLabs 16/22, OpenAI 0/22

| Model | Human transcript | ElevenLabs transcript |
|---|---|---|
| OpenAI gpt-4o-transcribe | ✗ Necesito que me forwarees el correo del cliente. | ✓ Necesito que me forwardees el correo del cliente. |
| Azure MAI-Transcribe-2 | ✗ Necesito que me formalices el correo del cliente. | ✓ Necesito que me forwardees el correo del cliente. |
| Gemini 3.5 Transcribe | ✗ Necesito que me guardes el correo del cliente. | ✓ Necesito que me forwardees el correo del cliente. |

### ja-1b-006 (Japanese, 1b, hard)

Sentence: 新宿 station is a maze during rush hour.  
Key: 新宿  
Models passing: human 18/21, ElevenLabs 7/21, OpenAI 1/21

| Model | Human transcript | ElevenLabs transcript |
|---|---|---|
| OpenAI gpt-4o-transcribe | ✓ Shinjuku Station is a maze during rush hour. | ✓ Shinjuku Station is a maze during rush hour. |
| Azure MAI-Transcribe-2 | ✓ Shinjuku Station is a maze during rush hour. | ✗ Shinjuk Station is a maze during rush hour. |
| Gemini 3.5 Transcribe | ✓ Shinjuku station is a maze during rush hour. | ✓ Shinjuku Station is a maze during rush hour. |

### ja-1a-003 (Japanese, 1a, hard)

Sentence: The 予算 for Q3 got cut again.  
Key: 予算  
Models passing: human 15/21, ElevenLabs 5/21, OpenAI 0/21

| Model | Human transcript | ElevenLabs transcript |
|---|---|---|
| OpenAI gpt-4o-transcribe | ✓ The yo-san for Q3 got cut again. | ✗ The yozan for Q3 got cut again. |
| Azure MAI-Transcribe-2 | ✓ The YoSan for Q3 got cut again. | ✗ The Yosang for Q3 got cut again. |
| Gemini 3.5 Transcribe | ✗ The your son for Q3 got cut again. | ✗ The Yosano for Q3 got cut again. |

## Caveats

- One speaker per language, so language, speaker, accent and microphone are confounded. Indonesian, Chinese and Japanese are all read by Joshua, Spanish by Chimdi, Korean by Junghoon; a model's human score mixes the language with that one voice.
- 20 tasks per language (4 per category: 2 hard, 2 easy), so per-language and per-category cells are 20 and 20×models clips; the per-model CIs above are wide.
- Human clips are browser/phone recordings (webm, 16 kHz mono after conversion) with room noise; TTS clips are clean studio-quality audio.
- Hard/easy were chosen on ElevenLabs TTS, see the regression-to-the-mean note above.
- Same model and settings as the TTS runs, except Whisper large-v3-turbo: its TTS rows came from mlx-whisper on a Mac, its human rows from faster-whisper (fp16) on a Modal L4. Any model with n under 100 is partial.
