# CodeSwitch Bench task spec

One JSON object per line, UTF-8, no comments. 250 lines per language: 50 per category.

## Fields

- `id`: `<lang>-<category>-<NNN>`, e.g. `zh-1a-001` (NNN 001–050 per category)
- `lang`: `id` (Indonesian), `ko` (Korean), `zh` (Mandarin, simplified), `es` (Spanish), `ja` (Japanese)
- `category`: `1a` | `1b` | `2a` | `2b` | `3`
- `matrix`: language of the sentence frame: `en` for 1a/1b, the foreign language for 2a/2b, `mixed` for 3
- `text`: the exact sentence a speaker reads aloud and the TTS voices. Foreign words in their normal script (汉字, 한글, 日本語, Latin for id/es)
- `keys`: list of key phrases the transcript must contain. 1 key for 1a/1b/2a/2b (2 allowed in 1b only when the sentence names two places), 2 keys for category 3. Each key:
  - `text`: the key phrase exactly as in `text`
  - `accept`: every correct written form, most canonical first
  - `accept_translit`: forms that are correct only under a lenient reading (see per-category rules); may be empty
  - `gloss`: English meaning
- `position`: where the switched word sits: `start` (first three words), `middle`, `end`. For category 3: `foreign-first` or `english-first`
- `domain`: `business` | `daily` | `food` | `place` | `culture` | `tech`
- `review`: `true` if a native speaker should double-check naturalness or spelling, else `false`

## Categories

- **1a English sentence + one random foreign word.** An ordinary word or short phrase (max 2 words) that has a common English translation and is not used as a loanword in English. Spread positions about evenly across start, middle, end.
- **1b English sentence + one foreign word with no English equivalent.** Foods and dishes, place names (cities, districts, streets, stations, landmarks), cultural concepts, titles and kinship terms.
- **2a Foreign sentence + one random English word.** An English word a native speaker would not normally borrow (the native word is the usual choice). Spread positions.
- **2b Foreign sentence + one English loanword.** Words bilingual professionals really borrow: meeting, deadline, KPI, TLDR, follow up, invoice, cancel, update, feedback, slide, budget, approve, etc. Include native affixes where natural (Indonesian `di-`, `nge-`, `-nya`; Korean `-하다`, `-해`; Japanese `する`, `して`; Spanish verb forms like `forwardear`/`chequear` only if really used).
- **3 Clause switch.** One clause in English, the other in the foreign language. 25 `foreign-first`, 25 `english-first`. Keys are 2 content words from the foreign clause.

## Accepted spellings

- `accept` for foreign words: native script (zh: simplified and traditional; ja: the usual kanji/kana form and plain-kana form; ko: hangul), standard romanization with and without tone marks/macrons (zh: pinyin joined and spaced, e.g. `xiaolongbao`, `xiao long bao`, `xiǎolóngbāo`; ja: Hepburn, e.g. `onigiri`, `ramen`/`rāmen`; ko: Revised Romanization plus common alternates, e.g. `tteokbokki`/`ddeokbokki`), with and without diacritics for es/id, and the established English name for places (Chongqing, Seoul, Tokyo, Mexico City for Ciudad de México).
- Never put the English translation in `accept` or `accept_translit`. Translating the word is the failure we measure.
- `accept` for English words (2a, 2b): the English spelling and common variants (`TLDR`, `TL;DR`, `tl dr`; `follow up`, `follow-up`, `followup`). For Indonesian affixed forms, include hyphenated and joined forms (`di-reschedule`, `direschedule`, `di reschedule`).
- `accept_translit` for 2a/2b in ja and ko: the katakana/hangul transliteration (`ミーティング`, `미팅`, `데드라인`), because writing a loanword in native script is standard there. In zh/id/es it is usually empty. For category 1 it holds non-standard but recognizable romanizations, if any.

## Quality bar

- Natural speech a bilingual person would actually say, mostly about work (meetings, clients, invoices, deadlines, projects) and some daily life. About 60% `business`/`tech`, the rest daily, food, place, culture.
- 6 to 20 words (or about 10–35 characters for zh/ja), speakable in 3–6 seconds.
- No repeated key word within a category; vary sentence shapes.
- The key `text` must appear verbatim in `text`.
- Set `review: true` on anything you are not sure a native speaker would say.
