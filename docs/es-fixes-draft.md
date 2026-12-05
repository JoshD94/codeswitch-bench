# Spanish task set: fixes

Applied on branch `es-task-fixes`: items 1–29 except the four marked **REVERTED** below. Each item lists the task id, the original text, and the change. Accept lists follow `tasks/SPEC.md` (accented and unaccented forms, never the English translation).

**Reverted after checking `results/graded.jsonl`** (TTS audio, no hint, 10–14 models):

- **4. es-1a-009** "Ya sé…": 57% of models fail (they write "Yes"). Kept as is.
- **5. es-1a-012** "Pues…": 64% fail (they write "Boys"). Kept as is.
- **19. es-1b-020** "Monterrey": 91% fail (they write the California "Monterey"). Kept as is.
- **9. es-2b-004**: in the human recording subset, so the text stays as recorded. 2b now has 25 start, 18 middle, 7 end.

Still to do: regenerate TTS for the 19 tasks whose text changed, re-run the models on them, and re-grade all 25 changed tasks. Items 30–35 are not applied (30 needs a fluent speaker; 31 is obsolete because all 1,250 clips now have TTS).

## 1. Replace 8 sentence-initial interjections in 1a with content words

1a-001 to 016 are all discourse markers. Keep 8 of them (Oye, Pasado mañana, Oigan, Por cierto, Ojalá, Neta, Órale, Menos mal) as a small "interjection" group, and replace the other 8 with nouns or time words a bilingual would actually switch. All stay `position: start`.

1. **es-1a-003** "Mira, the numbers are actually better than last quarter."
   → "La junta got moved to three o'clock." key `junta` = meeting; accept `junta`; domain business
2. **es-1a-004** "Bueno, let's start the meeting without him."
   → "El jueves we present the roadmap to the board." key `El jueves` = on Thursday; accept `El jueves`, `el jueves`; domain business
3. **es-1a-008** "Claro, I can join the call at three."
   → "Los recibos from the trip are in my backpack." key `recibos` = receipts; accept `recibos`; domain business
4. **es-1a-009** "Ya sé, the numbers don't look great this month."
   → "Mi esposa says I check email way too late." key `esposa` = wife; accept `esposa`; domain daily
5. **es-1a-012** "Pues, I think we should push the launch to next week."
   → "Las ventas went up twelve percent this quarter." key `ventas` = sales; accept `ventas`; domain business
6. **es-1a-013** "Rápido, send me the contract before five."
   → "El almacén is running low on shipping boxes." key `almacén` = warehouse; accept `almacén`, `almacen`; domain business
7. **es-1a-015** "Afortunadamente the client liked the demo."
   → "Ayer the server crashed twice during the demo." key `Ayer` = yesterday; accept `Ayer`, `ayer`; domain tech
8. **es-1a-016** "La verdad, I didn't read the whole proposal."
   → "El contador needs all the receipts by Friday." key `contador` = accountant; accept `contador`; domain business

## 2. Add end positions to 2b (currently 25 start, 25 middle, 0 end)

Move 8 middle items to the end by reordering the sentence. Keys and accept lists stay the same; only `text` and `position` change. Result: 25 start, 17 middle, 8 end.

9. **es-2b-004** "Ya te mandé el email con la propuesta." → "Ya te mandé la propuesta por email." `position: end`
10. **es-2b-008** "Te paso el link de la llamada por WhatsApp." → "Por WhatsApp te paso el link." `position: end`
11. **es-2b-011** "¿Ya subiste las slides a la carpeta compartida?" → "¿Ya están listas las slides?" `position: end`
12. **es-2b-019** "Hay que hacer el deploy antes de las seis." → "Antes de las seis tiene que salir el deploy." `position: end`
13. **es-2b-024** "Ya está listo el dashboard de ventas." → "Ventas ya tiene listo su dashboard." `position: end`
14. **es-2b-026** "Ya les mandé el reminder a todos los asistentes." → "A todos los asistentes ya les mandé el reminder." `position: end`
15. **es-2b-034** "Vamos a hacer un webinar para los clientes nuevos." → "Para los clientes nuevos vamos a hacer un webinar." `position: end`
16. **es-2b-047** "Ya hice el check-in en el hotel, nos vemos abajo." → "Nos vemos abajo, ya hice el check-in." `position: end`

## 3. Fix the weakest flagged sentence

17. **es-2a-016** "Again se cayó el internet en la oficina." → "Se cayó el internet en la oficina again." `position: end`, `review: false`. Key `text` becomes lowercase `again` (accept `again`, `Again`) so it still appears word for word in the sentence. This also evens 2a positions (16 start, 17 middle, 17 end).

## 4. Decide the "Mexico City" policy (1b-032)

18. **es-1b-032** accepts `Mexico City` for *Ciudad de México*. That is a translation, which the eval otherwise counts as a failure.
    - **Option A (recommended):** remove `Mexico City` from `accept`. A model that writes it translated the word.
    - **Option B:** keep it, and add a sentence to SPEC.md saying places with an established English name are the one exception.

## 5. Swap famous cities in 1b for less-known places

English-trained models already know these names, so they would pass almost every time and tell us little.

19. **es-1b-020** "The vendor flew in from Monterrey this morning." → "The vendor flew in from Hermosillo this morning." key `Hermosillo`; accept `Hermosillo`; gloss "city in northwestern Mexico"
20. **es-1b-021** "We're opening a second office in Medellín next year." → "We're opening a second office in Bucaramanga next year." key `Bucaramanga`; accept `Bucaramanga`; gloss "city in Colombia"
21. **es-1b-024** "Our team offsite is in Oaxaca this spring." → "Our team offsite is in Tepoztlán this spring." key `Tepoztlán`; accept `Tepoztlán`, `Tepoztlan`; gloss "town south of Mexico City"
22. **es-1b-033** "Our Colombian devs are mostly in Cali and Barranquilla." → "Our Colombian devs are mostly in Pereira and Manizales." keys `Pereira`, `Manizales`; glosses "city in Colombia"

## 6. Replace easy cognate keys in category 3

Same sentences unless noted; swap a cognate key for a word that does not sound like English.

23. **es-3-007** keys `revisar`, `números` → `revisar`, `otra vez` (accept `otra vez`)
24. **es-3-015** keys `alguien`, `código` → `alguien`, `revise`
25. **es-3-030** keys `contratar`, `proyecto` → `quieren`, `contratar`
26. **es-3-037** keys `aprobación`, `finanzas` → `todavía` (accept `todavía`, `todavia`), `aprobación`
27. **es-3-039** keys `nomás`, `colores` → `nomás` (accept `nomás`, `nomas`), `faltan`
28. **es-3-042** "We hit our sales target, vamos a celebrar el viernes." → "We hit our sales target, hay que festejar con el equipo." keys `festejar`, `equipo`
29. **es-3-046** "I'm leaving early today, tengo cita con el dentista." → "I'm leaving early today, me duele muchísimo la muela." keys `duele`, `muela`

## 7. Clear the other review flags (needs a fluent speaker's sign-off)

30. Set `review: false` on **es-1b-048** (puente), **es-2b-026** (reminder), **es-2b-037** (forwardees), **es-2b-043** (invoice), **es-2b-044** (reschedule) once a fluent speaker confirms they sound natural. For 2b-037, consider adding `forwardes` to `accept_translit`.

## 8. TTS subset and voice (for the teammate generating audio)

31. **Pick the TTS subset by position, not by number.** Right now only 001–010 per category have audio, which is all start position in 1a and 2a and all foreign-first in 3. Proposed 10 per category:
    - 1a: 3 start (001, 007, 011), 4 middle (017, 021, 025, 030), 3 end (033, 037, 046)
    - 1b: 4 food (001, 005, 011, 015), 3 place (019, 022, 029), 3 culture (034, 037, 049)
    - 2a: 3 start (001, 006, 014), 4 middle (018, 021, 028, 030), 3 end (035, 045, 047)
    - 2b: 4 start (001, 002, 012, 021), 3 middle (005, 014, 027), 3 end (004, 019, 026, using the new texts above)
    - 3: 5 foreign-first (001, 003, 008, 017, 024), 5 english-first (026, 033, 036, 038, 044)
32. **Use a Spanish-capable voice.** `scripts/tts.py` uses Sarah and Eric, which are American English voices, so Spanish words may come out anglicized. Use a native Spanish voice for the es clips (at least 2a, 2b and 3). The manifest already records `voice_name` per clip, so results can be split by voice later.

## 9. Notes for the grader (no task changes)

33. Match keys as whole words, not substrings: `pen` (2a-019) is inside "open", `mes` (1a-048) inside "mesa", `Dona` (1b-038) inside "Donald".
34. Expect very established 2b loanwords (`email`, `link`, `team`, `like`, `laptop`, `marketing`) to pass nearly always. Keep them as an easy control group and say so in the write-up.

## After applying

35. Run `python3 scripts/validate_tasks.py` (must report 0 errors), then regenerate TTS only for the changed ids that are in the TTS subset.
