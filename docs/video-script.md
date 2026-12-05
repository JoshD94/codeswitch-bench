# Demo video script (≤ 2:00)

Narrator: Korean-speaking teammate. Fill in the `{{…}}` blanks, then read the quoted lines aloud. *(optional)* lines can be cut if you run long.

**Blanks**
- `{{NAME}}`: your first name
- `{{BACKGROUND}}`: one clause, e.g. "I grew up speaking Korean at home and English at school"
- `{{WORK_MOMENT}}`: one clause, e.g. "in group chats with my lab, half of every sentence is Korean"
- `{{me / a bilingual speaker}}`: say "me" only if the human clip of `ko-1a-038` is your voice

---

## 1. It looks solved (0:00–0:20)
*Screen: title card, then you on camera.*

> "Hi, I'm {{NAME}}. Speech-to-text feels like a solved problem. Vendors advertise accuracy in the high nineties, and the best models transcribe clean English almost perfectly. Even the benchmarks that test mixed-language speech report error rates in the single digits. So why would anyone still be working on this?"

## 2. Where it breaks (0:20–0:45)
*Screen: Explorer pages for `ko-1a-024` and `ko-1a-031`. Play each clip, then show the transcripts.*

> "Because most people who speak two languages mix them, often mid-sentence. Listen. A Korean speaker says *'We have to fix that 오류 before the demo.'* 오류 means 'error'. Every model we tested gets it wrong, and almost all of them write 'audio'. Another says *'My manager said our 매출 dropped last month.'* 매출 means 'sales'. Models write 'metric' or 'metro'. The English around the switched word is perfect. The switched word, the one that carried the meaning, is gone."

## 3. Why it matters (0:45–1:05)
*Screen: you on camera, or a video call with live captions.*

> "{{BACKGROUND}}. And {{WORK_MOMENT}}. That's normal for millions of non-native English speakers at work. The switched word is usually the important one: a client's name, a city, a number, a deadline. When meeting notes, captions, or a call-center log drop it, the record is wrong, and nobody notices, because the rest of the sentence reads fine."

## 4. How we tested (1:05–1:25)
*Screen: Method page, then the leaderboard.*

> "So we built CodeSwitch Bench: 1,250 sentences in five language pairs, Korean, Spanish, Mandarin, Japanese and Indonesian, each mixed with English. We ran 23 speech models and graded only the switched word, against spellings native speakers approved. Translating it into English counts as a miss. We tested both AI voices and real bilingual speakers."

*(optional)* > "The best model gets the switched word right 74% of the time. The weakest, 18%."

## 5. Demo: AI voice vs human voice (1:25–2:00)
*Screen: the sentence with 답장 highlighted. Play the AI clip, then the human clip, then show this table.*

| Model | AI voice | Human voice |
|---|---|---|
| ElevenLabs Scribe v3 | ✓ 답장 | ✗ 탑장 |
| Google Chirp 3 | ✓ 답장 | ✗ top 10 |
| AssemblyAI | ✓ 답장 | ✗ tap-jong |
| Grok STT | ✓ 답장 | ✗ tapjang |
| Deepgram Nova-3 | ✗ tapzung | ✗ tapjang |
| Gemini 3.5 | ✓ 답장 | ✓ 답장 |
| gpt-4o-transcribe | ✓ 답장 | ✓ 답장 |
| **Fails, 13 models** | **2** | **5** |

> "Here's one more. *'The whole team is still waiting on your 답장.'* 답장 means reply. With an AI voice, almost every model gets it. Now here's {{me / a bilingual speaker}} saying the same sentence. ElevenLabs writes a different Korean word. Google hears 'top 10'. The failures more than double."

> "That gap holds across the benchmark. On the same sentences, real speakers drop model accuracy from about 68% to about 33%. CodeSwitch Bench is open: tasks, grader and every transcript."

---

## For the editor (not read aloud)

- All results are real: ElevenLabs TTS for the AI voice, no language hint, strict grading. `ko-1a-024` and `ko-1a-031` fail on 23 of 23 models.
- The 68% → 33% human number comes from a partial set (61 clips, es/id/ko). Refresh it before final export.
- **Backup demo sentences:**
  - `ko-1a-016` 전화번호 (phone number): Gemini, Chirp and gpt-transcribe translate it to "phone number". Fails: 7 of 13 on the AI voice, 6 of 13 on the human voice.
  - `ko-1a-033` 야근 (overtime): almost every model fails on both voices, e.g. "yoga" and "Jargon".
- If you re-record the demo clip, reprint the table:

```bash
python3 -c "import json;[print(r['source'],('PASS' if r['pass_strict'] else 'FAIL'),r['model'],'|',r['text']) for r in map(json.loads,open('results/graded.jsonl')) if r['id']=='ko-1a-038' and r['hint']=='none']"
```

- Record at 1080p and keep each table on screen at least 3 seconds. Give the AI-vs-human moment the longest beat.
