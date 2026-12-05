# Demo video script (≤ 2:00)

Narrator: Junghoon. Read the quoted lines. Slide numbers match https://codeswitch-bench.pages.dev/slides/. Confirm the two personal lines in section 1 and 3 are true for you, and change them if not.

---

## 1. It looks solved (0:00–0:15)
*Slide 1, then Junghoon on camera.*

> "Hi, I'm Junghoon. I grew up speaking Korean at home and English at school. Speech-to-text looks solved. The best models transcribe clean English almost perfectly, and vendors advertise accuracy in the high nineties."

## 2. Where it breaks (0:15–0:40)
*Slides 2 and 3. Play each clip from the Explorer before the slide shows the result.*

> "But people who speak two languages mix them, often mid-sentence. Listen. *'We have to fix that 오류 before the demo.'* 오류 means error. We tested 22 speech systems. None of them got it right. Every one wrote 'audio'."

> "*'My manager said our 매출 dropped last month.'* 매출 means sales. Again, zero out of 22. Most wrote 'metro' or 'metric'. The English around it is perfect. The one word that carried the meaning is gone."

## 3. Why it matters (0:40–0:55)
*Junghoon on camera.*

> "In my group chats, half of every sentence is Korean. Millions of people work like this. The switched word is often the important one: a client's name, a place, a number. When captions or meeting notes lose it, the record is wrong, and nobody notices, because the rest reads fine."

## 4. How we tested (0:55–1:20)
*Slides 4, 5, 6.*

> "So we built CodeSwitch Bench. 1,250 sentences in Korean, Spanish, Mandarin, Japanese and Indonesian, each mixed with English. We ran 22 speech systems and graded only the switched word, against spellings native speakers approved. Translating it into English counts as a miss."

> "The best system, ElevenLabs Scribe, gets the switched word right 86% of the time. The weakest gets 23%."

> "The hardest case is a foreign word inside an English sentence. Models get it right only 41% of the time."

## 5. AI voice and human voice (1:20–1:55)
*Slide 7: play the AI clip, then the human clip of `ko-1a-038`. Slide 8: hold the table at least 3 seconds. Slide 9: the three bars.*

> "Most benchmarks like this use AI voices. We also recorded real speakers. *'The whole team is still waiting on your 답장.'* 답장 means reply. Here's the AI voice. *[play]* And here's me. *[play]*"

> "On the AI voice, 9 of 22 systems miss it. On my voice, 12 miss it. ElevenLabs writes a different Korean word. Google hears 'top 10'."

> "Across all 101 sentences we recorded, the ElevenLabs voice scores 68%, real people 58%, and the OpenAI voice 44%. Switching from one AI voice to the other drops the average score by 19 points."

## 6. Close (1:55–2:00)
*Slide 10.*

> "CodeSwitch Bench is open source: every sentence, recording, grader and transcript."

---

## For the editor (not read aloud)

- Numbers are from main on 2026-12-05 at 5:30 PM ET: ElevenLabs voice, no language hint, strict grading, 22 systems (Groq removed, Wispr Flow included).
- `ko-1a-024` (오류) and `ko-1a-031` (매출) pass on 0 of 22 systems.
- `ko-1a-038` (답장) fails on 9 of 22 with the AI voice and 12 of 22 with Junghoon's voice.
- Three-voice numbers: results/findings.md, finding 3 (101 sentences, one speaker per language). The OpenAI voice is 19 points below the ElevenLabs voice over all 1,250 sentences (finding 4).
- Backup sentences: `ko-1a-016` 전화번호 (models translate it to "phone number"), `ko-1a-033` 야근 (heard as "yoga", "Jargon").
- Record at 1080p. Give the AI-vs-human moment the longest beat.
