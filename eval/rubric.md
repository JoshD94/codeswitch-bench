# CodeSwitch Bench adjudication rubric

A speaker read `sentence` aloud. A speech-to-text model produced `transcript`. The code grader found that at least one key phrase in `keys` is missing from the transcript. Decide whether the key phrase is in fact present.

Judge only the listed keys. Ignore every other error in the transcript.

## PASS

The key phrase is present in the transcript in the same language as the sentence, and the only differences from an `accept` form are formatting:

- spacing, including words run together or split (`BuSadi` for `Bu Sadi`, `회 의` for `회의`)
- punctuation, quotation marks, apostrophes, casing (`TL;DR`, `"deadline"`)
- hyphenation (`followup`, `follow-up`, `follow up`)
- script variant of the same word: traditional vs simplified (`現金` / `现金`), kanji vs kana of the same Japanese word (`資料` / `しりょう` / `シリョウ`), okurigana variants (`打ち合わせ` / `打合せ`), full-width vs half-width
- digits vs written numbers for the same number (`seis` / `6`, `五万` / `50,000`)
- an attached grammatical affix on an otherwise exact key (`meetingnya`, `airports`, `deadline을`)
- a legitimately correct spelling the accept list missed, such as a standard romanization variant (`ddeokbokki`). Set `accept_gap: true` for these.

For a PASS, `evidence` gives, for each key you judge, the shortest exact substring of the transcript that is the key (with an attached affix if any), copied character for character. Do not include neighbouring words.

## FAIL

Give exactly one label, for the first key that is missing:

- `translated`: the meaning is rendered in the other language. `上司` → "boss"; `meeting` → `会議`; `harga` → "price".
- `phonetic`: written by sound in the wrong language or script, or a garbled spelling, including real words of the other language that only sound alike. `洗澡` → "she sow"; `rawon` → "raw one"; `xianjin` → "xianjing"; `Mas` → "Mass".
- `wrong_word`: a different word in the key's own language, unrelated in meaning. `지갑` → `가방`; `cansado` → `casado`.
- `partial`: only part of a multi-word key. `rosca de reyes` → "rosca".
- `dropped`: the key is simply absent, with nothing in its place.
- `other`: anything else (empty transcript, hallucinated text, wrong language for the whole sentence).

A misspelling is a FAIL (`phonetic`), even when close, unless it is a recognised standard spelling of the word.

An English key respelled the way the other language would write it (`miting`, `bajet`, `timo`, `picho`) is `phonetic`, unless that exact form is in `accept_translit`. For English keys, `accept_gap` only covers English spelling variants (`organisation` / `organization`).

## Output

One object per row: `id`, `verdict` (`PASS` or `FAIL`), `label` (`formatting` for PASS, otherwise one FAIL label), `evidence` (list of exact transcript substrings, one per judged key; empty list for FAIL), `accept_gap` (true or false), `fallback_label` (the FAIL label that would best describe the difference if it were not a PASS; for a FAIL, the same as `label`), `why` (12 words or fewer).
