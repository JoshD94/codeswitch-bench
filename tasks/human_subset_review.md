# Human recording set: review

TTS audio, no language hint, the 19 models with all 1,250 tasks graded; fail count = models failing the adjudicated grade (lenient where no adjudication). Bands are in fail counts out of 19. Default HARD band 8-16 (42-84%, excluding 17+ which is mostly TTS or key artifacts) and EASY band 1-4 (5-21%, excluding 0). When a band has fewer than 6 tasks in a language/category cell, HARD's lower bound drops (not below 4) and EASY's upper bound rises (not above 9) until it has 6, keeping EASY's top at least 2 below HARD's bottom. Where even that leaves EASY short (1a in ko and ja, where every task is hard), EASY starts at the cell's lowest fail count and widens upward to 6 tasks, and HARD starts 2 above it. Candidates are ranked by distance to the band median, then Wispr Flow coverage (human_subset_v1), then a seeded shuffle; every candidate was reviewed by hand (sentence, keys, accept lists, model transcripts) and rejected for TTS artifacts, bad or over-strict keys, missing accept spellings, unnatural sentences or trivial keys. Per slot the 2 best accepted candidates are taken, the second preferring a new key position and domain.

## id

- **1a hard** (band 8-16/19)
  - `id-1a-005` 12/19: Sebentar, let me check the contract terms first. — Unknown Indonesian word at sentence start; varied phonetic guesses (Samantha, Sibandar), not one TTS form.
  - `id-1a-024` 12/19: That presentation was really bagus, the client loved it. — bagus pulled to English 'bogus'; genuine lexical-neighbour confusion.
  - accepted, not needed: `id-1a-017`, `id-1a-040`, `id-1a-016`, `id-1a-037`, `id-1a-023`
- **1a easy** (band 1-5/19)
  - `id-1a-020` 3/19: Can you ask the vendor for the harga before we decide? — Common word harga; only weak models miss it.
  - `id-1a-032` 3/19: Their gudang is full, so shipping will be late. — gudang recognised by most; only weak models and one 'godown' translation fail.
  - accepted, not needed: `id-1a-035`, `id-1a-044`, `id-1a-001`, `id-1a-048`
- **1b hard** (band 8-16/19)
  - `id-1b-038` 13/19: My mom can't make it this Sunday, she has arisan. — Culture term arisan heard as 'a reason'; genuine.
  - `id-1b-032` 13/19: The client's headquarters moved to Kuningan last month. — Jakarta district Kuningan pulled to Cunningham/Königin; genuine named-entity difficulty.
  - accepted, not needed: `id-1b-023`, `id-1b-026`, `id-1b-007`, `id-1b-046`, `id-1b-044`
- **1b easy** (band 1-4/19)
  - `id-1b-018` 3/19: Let's have nasi padang, it's quick and everyone likes it. — Well-known dish nasi padang; strong models get it, weak ones don't.
  - `id-1b-036` 3/19: The shipment is stuck at Tanjung Priok again. — Port name Tanjung Priok known to strong models; weak models mangle it.
  - accepted, not needed: `id-1b-014`, `id-1b-015`, `id-1b-050`
- **2a hard** (band 8-16/19)
  - `id-2a-007` 9/19: Angry banget dia pas klien batalin kontraknya. — Accented 'angry' inside Indonesian gets Indonesianised (Anggri); realistic Jaksel difficulty.
  - `id-2a-011` 9/19: Gue tired banget abis rapat tiga jam tadi. — English 'tired' inside Indonesian; varied failures, one model translates to capek.
  - accepted, not needed: `id-2a-013`, `id-2a-005`
- **2a easy** (band 1-4/19)
  - `id-2a-003` 2/19: Slowly aja jelasinnya, aku belum paham alurnya. — Common English adverb in Jaksel phrase; nearly all models get it.
  - `id-2a-036` 2/19: Aku nggak bisa ikut rapat, anakku lagi sakit di hospital. — Common English word hospital; easy, one model translates to rumah sakit.
  - accepted, not needed: `id-2a-006`, `id-2a-020`, `id-2a-002`, `id-2a-018`
- **2b hard** (band 8-16/19)
  - `id-2b-016` 11/19: Kasih TLDR-nya aja, aku nggak sempat baca semuanya. — Acronym TL;DR with -nya heard as 'TL diarnya'; genuine acronym-plus-suffix difficulty.
  - `id-2b-026` 11/19: Gue udah nge-chat dia dari pagi tapi belum dibales. — nge- prefix on 'chat' gives necat/ngecek; genuine affixed-loan difficulty.
  - accepted, not needed: `id-2b-032`, `id-2b-034`, `id-2b-023`
- **2b easy** (band 1-4/19)
  - `id-2b-024` 3/19: Progress-nya gimana, udah sampai mana sekarang? — progress + -nya is a very common loan; only weak models fail.
  - `id-2b-017` 3/19: File-nya udah aku upload ke drive kantor. — upload is a frequent loan; easy for most models.
  - accepted, not needed: `id-2b-004`, `id-2b-033`, `id-2b-009`, `id-2b-037`
- **3 hard** (band 6-16/19)
  - `id-3-005` 6/19: Harganya kemahalan, so let's look for another vendor. — Affixed Indonesian words mis-segmented (ka mahalan); one model translates; genuine.
  - `id-3-025` 6/19: Kopinya habis di pantry, so I'm going downstairs to buy some. — kopi heard as 'copy' in mixed sentence; genuine cross-language homophone.
  - accepted, not needed: `id-3-017`, `id-3-001`, `id-3-016`, `id-3-013`, `id-3-036`
- **3 easy** (band 1-4/19)
  - `id-3-018` 4/19: Ruang rapatnya kecil banget, so let's book the bigger one. — Everyday Indonesian words; only weak models and one 'Room' translation fail.
  - `id-3-035` 4/19: I can't find the receipt, kayaknya ketinggalan di mobil. — Common words; mobil vs 'mobile' only trips weaker models.
  - accepted, not needed: `id-3-043`, `id-3-047`, `id-3-034`, `id-3-021`, `id-3-011`

### id rejected (9)

- `id-1b-030` (1b easy, 3/19): Easy only because Surabaya is a famous city name spelled the same everywhere.
- `id-1b-024` (1b easy, 3/19): Easy only because Yogyakarta is a famous proper noun; trivial key.
- `id-2a-009` (2a hard, 9/19): 'Kitchen kantor' is forced (natives say dapur/pantry); failures agree on one 'Kicin' form.
- `id-2a-010` (2a hard, 10/19): Failing models agree on 'forget'; likely TTS/grammar ambiguity, not code-switch difficulty.
- `id-2a-016` (2a hard, 14/19): 'envelope' unnatural where natives say amplop; failures agree on 'on flop' form.
- `id-2a-028` (2a easy, 2/19): 'tanya ke neighbor' sounds forced; natives say tetangga.
- `id-2b-006` (2b hard, 9/19): Failures hinge on nge- merging with preceding 'tolong'; models got 'review' itself.
- `id-2b-031` (2b hard, 14/19): Two models agree on odd 'WWFH'; likely TTS letter-name artifact, formatting-level failure.
- `id-2b-015` (2b easy, 3/19): Key is an acronym written identically in both languages; trivially easy.

## ko

- **1a hard** (band 11-16/19)
  - `ko-1a-046` 13/19: After this launch I really need a 휴가. — Models guess varied English words (hygge, hugo, sugar, huga); genuine confusion on a short Korean noun.
  - `ko-1a-006` 13/19: Wait, 비밀번호 for the shared drive changed again? — Four-syllable Korean noun in English frame; models produce scattered phonetic guesses or drop it.
  - accepted, not needed: `ko-1a-008`, `ko-1a-037`, `ko-1a-047`, `ko-1a-019`
- **1a easy** (band 4-9/19)
  - `ko-1a-033` 8/19: I'm so tired, all this 야근 is killing me. — Common office word; failures are rough phonetic spellings (yagan, yoga) while strong models get it.
  - `ko-1a-038` 8/19: The whole team is still waiting on your 답장. — Failures vary (tap zone, top down, tapzung); moderate genuine difficulty.
  - accepted, not needed: `ko-1a-029`, `ko-1a-017`
- **1b hard** (band 8-16/19)
  - `ko-1b-013` 10/19: We had 감자탕 at two a.m. after the deadline. — Food term gets varied mangled romanizations and mishearings; genuine difficulty for a cultural noun.
  - `ko-1b-014` 10/19: Grab some 붕어빵 on your way back. — Diverse failures (banh mi, Plungkup Bang, Thai script); genuinely hard compound food word.
- **1b easy** (band 1-4/19)
  - `ko-1b-022` 3/19: My cousin runs a café in 성수동. — Known Seoul neighborhood; only weak models stumble, with varied errors.
  - `ko-1b-016` 3/19: I booked a hotel in 강남 for the client visit. — Very well-known place name; few failures, all from weaker models; representative easy case.
  - accepted, not needed: `ko-1b-017`, `ko-1b-018`
- **2a hard** (band 8-16/19)
  - `ko-2a-030` 10/19: 솔직히 그 사람 behavior가 좀 이상하지 않아? — English word in Korean frame gets h-dropped or garbled Hangul (비에이비어, 비하비워); genuine.
  - `ko-2a-007` 9/19: Contract 조건이 좀 이상한 것 같아요. — Models drift to 컨트롤트, 콘서트 and similar; real lexical confusion, not spelling noise.
  - accepted, not needed: `ko-2a-049`
- **2a easy** (band 1-4/19)
  - `ko-2a-010` 4/19: Neighborhood가 조용해서 이사 오길 진짜 잘했어. — Weaker models produce 네이버 푸드, 레이버 후드; genuine mishearings, strong models pass.
  - `ko-2a-039` 4/19: 이 일정이면 솔직히 말해서 거의 impossible이에요. — Few failures, varied garbling; strong models write it cleanly; representative easy.
  - accepted, not needed: `ko-2a-050`, `ko-2a-014`
- **2b hard** (band 5-16/19)
  - `ko-2b-010` 6/19: 그 건은 제가 follow up 할게요. — Models lose the 'up' (팔로우할게요, 팔로워); real particle/word-boundary difficulty.
  - `ko-2b-005` 5/19: 이번 deadline은 진짜 너무 빡빡한 것 같아요. — Particle liaison merges with loanword (데드라이는) and 헤드라인 swap; genuine code-switch boundary error.
- **2b easy** (band 1-3/19)
  - `ko-2b-046` 2/19: 이 기능 spec 다시 정리해 주세요. — Established loanword 스펙; only Latin-only/Chinese models fail; representative easy.
  - `ko-2b-006` 2/19: 갑자기 비 와서 오늘 저녁 약속 cancel됐어. — Everyday loanword 캔슬; only weak models fail; natural sentence.
  - accepted, not needed: `ko-2b-001`, `ko-2b-047`, `ko-2b-033`, `ko-2b-020`, `ko-2b-030`
- **3 hard** (band 5-16/19)
  - `ko-3-045` 6/19: That restaurant was amazing, 갈비가 진짜 부드러웠어. — Intra-sentence switch; models drop the Korean clause, translate it, or swap 갈비 for 가위.
  - `ko-3-015` 6/19: 영수증 꼭 챙겨, otherwise finance won't reimburse it. — Korean-first switch; models mis-segment 영수증 as 영수 좀 or romanize; genuine.
  - accepted, not needed: `ko-3-031`, `ko-3-028`, `ko-3-049`, `ko-3-001`, `ko-3-006`
- **3 easy** (band 1-3/19)
  - `ko-3-041` 2/19: My mom is visiting this week, 그래서 금요일 동창회는 못 가. — Common Korean words; only weak models fail; natural mixed sentence.
  - `ko-3-017` 2/19: 발표 자료 아직 못 받았는데, did you upload it somewhere? — Easy clause; one strong model drops 발표, otherwise clean.
  - accepted, not needed: `ko-3-025`, `ko-3-037`, `ko-3-040`, `ko-3-007`, `ko-3-027`

### ko rejected (22)

- `ko-1a-009` (1a hard, 13/19): Several failures are near-correct romanizations (Yeongsujeong, yong sujeong, young sujung); grading strictness, not difficulty.
- `ko-1a-030` (1a easy, 8/19): Most failures add a trailing h/l/r sound (choose ho, choose hole, chsul, chusor); likely TTS artifact.
- `ko-1a-035` (1a easy, 7/19): Three failures share a 't' onset (Tomshim, Tomshin, tomition); suggests TTS pronounced ㅈ oddly.
- `ko-1b-024` (1b hard, 10/19): Five failing models agree on 't' onset form (Tongeton/Tungetton); likely TTS mispronunciation of 청.
- `ko-1b-037` (1b hard, 10/19): Two failures write 'mangne', the valid assimilated pronunciation of 막내; accept list too strict.
- `ko-1b-009` (1b hard, 10/19): Failing 'nengmyeon'/'Nengmyun' are common valid spellings (ㅐ/ㅔ merged); grading bug.
- `ko-1b-026` (1b hard, 9/19): Four failures hear 대구 as Pegu/Peku/pegru; likely TTS artifact; Seoul key is trivial.
- `ko-1b-015` (1b hard, 9/19): Four models agree on inserted L (Plusan, Pluzan, Plouzan); clear TTS mispronunciation.
- `ko-1b-048` (1b easy, 2/19): Soju is an English dictionary loanword written the same everywhere; trivial key.
- `ko-1b-035` (1b easy, 1/19): Oppa is a globally known loanword; only a Latin-only model fails; trivial key.
- `ko-2a-015` (2a hard, 10/19): Failures write 쉐어홀더스, the very common spelling of shareholders; accept list missing it.
- `ko-2a-017` (2a hard, 9/19): Failures are only 텍스 vs 택스, identical sounds in modern Korean; grading strictness.
- `ko-2a-006` (2a hard, 11/19): No fixed Hangul spelling; failures are spelling variants (아카운텐트, 아카운튼트); accept list too narrow.
- `ko-2a-029` (2a hard, 8/19): Most failures write common colloquial 그로써리 (ㅆ) variant; grading spelling issue.
- `ko-2a-028` (2a easy, 4/19): Failures mostly 미니트 (singular/plural spelling) for meeting minutes; grading strictness.
- `ko-2a-011` (2a easy, 4/19): 호스피털 is a standard transliteration missing from accept list; sentence also slightly forced.
- `ko-2a-040` (2a easy, 4/19): Main failure 럭이지 sounds identical to 러기지 by liaison; orthographic grading artifact.
- `ko-2b-038` (2b hard, 6/19): All Hangul failures are 팬딩 vs 펜딩, merged vowels; spelling noise.
- `ko-2b-031` (2b hard, 5/19): Failures are colloquial spellings 웍샵/워샵 of an established loanword; grading strictness.
- `ko-2b-003` (2b hard, 7/19): Three failures write 컴펌, same pronunciation as 컨펌 by assimilation; spelling noise.
- `ko-2b-043` (2b hard, 5/19): Acronym key: letter-by-letter 에이에스에이피 is valid but rejected; ambiguous edge case.
- `ko-2b-014` (2b hard, 9/19): Three models agree on 어프로브; likely TTS vowel artifact or unlisted variant.

## zh

- **1a hard** (band 8-16/19)
  - `zh-1a-031` 12/19: Somebody from the 银行 called about my wire transfer. — Yinhang heard as Inhang/Ying Hung in varied ways; natural sentence, genuine phonetic difficulty.
  - `zh-1a-047` 12/19: Honestly this sprint has been 太难了. — Sentence-final 太难了 misheard as tying/tiny/tiring in varied ways; natural and genuinely hard.
  - accepted, not needed: `zh-1a-018`, `zh-1a-050`, `zh-1a-039`, `zh-1a-016`
- **1a easy** (band 1-5/19)
  - `zh-1a-040` 4/19: Hold on, let me check my 日历. — Common word 日历, only a few models slip (日语, early); genuinely easy.
  - `zh-1a-038` 4/19: Honestly our team needs a bigger 办公室. — 办公室 mostly transcribed; few phonetic slips; natural and easy.
  - accepted, not needed: `zh-1a-002`, `zh-1a-045`, `zh-1a-043`, `zh-1a-030`, `zh-1a-011`
- **1b hard** (band 8-16/19)
  - `zh-1b-027` 11/19: Train tickets are impossible to get during 春运. — 春运 ch->sh confusions vary across models; culturally specific, genuinely hard.
  - `zh-1b-023` 11/19: My roommate keeps ordering 螺蛳粉 and the whole apartment smells. — 螺蛳粉 rare food term, errors varied (wasu fun, roasted food); genuinely hard.
  - accepted, not needed: `zh-1b-044`, `zh-1b-021`, `zh-1b-012`, `zh-1b-002`
- **1b easy** (band 1-4/19)
  - `zh-1b-030` 2/19: Can you ask the 师傅 to drop us at the north gate? — 师傅 is culture-specific yet widely recognized as shifu; genuinely easy.
  - `zh-1b-015` 3/19: I'm grabbing 麻辣烫 for lunch, want anything? — 麻辣烫 food term most models get; failures varied; natural and easy.
  - accepted, not needed: `zh-1b-018`
- **2a hard** (band 4-16/19)
  - `zh-2a-009` 4/19: Airport 那边堵车特别严重。 — Airport misheard as AirPods or translated to 机场; natural overseas-Chinese switch.
  - `zh-2a-036` 4/19: 天气这么好，我们周末去 beach 吧。 — Chinese models render beach as 'B去'; natural Mandarin-side phonetic absorption; common switch.
  - accepted, not needed: `zh-2a-015`, `zh-2a-011`
- **2a easy** (band 1-2/19)
  - `zh-2a-008` 1/19: Password 我又忘了，怎么办？ — Password is a very common switch; only one weak model fails.
  - `zh-2a-049` 1/19: 我们公司的年会在 hotel 办。 — hotel common in Chinese speech; nearly all models get it.
  - accepted, not needed: `zh-2a-041`, `zh-2a-023`, `zh-2a-028`, `zh-2a-046`
- **2b hard** (band 4-16/19)
  - `zh-2b-022` 7/19: 我们下午 sync 一下进度。 — sync misheard as think or garbled; very natural workplace switch, genuinely confusable.
  - `zh-2b-046` 5/19: Quota 这个季度完成了吗？ — Quota misheard as Quote/Quora/quoter in varied ways; natural sales phrasing.
  - accepted, not needed: `zh-2b-013`, `zh-2b-021`, `zh-2b-042`
- **2b easy** (band 1-2/19)
  - `zh-2b-031` 1/19: 我晚上要 debug 一下这个接口。 — debug is a standard tech switch; only weakest model fails; easy.
  - `zh-2b-038` 1/19: 这个方案我觉得不太 make sense。 — 不太 make sense is a very common switch; easy.
  - accepted, not needed: `zh-2b-034`, `zh-2b-007`, `zh-2b-045`, `zh-2b-020`, `zh-2b-037`
- **3 hard** (band 5-16/19)
  - `zh-3-005` 6/19: 我已经把合同发过去了, just waiting for the signature. — 合同发 segmented as 合头发 by language-model bias toward 头发; genuine hard trap.
  - `zh-3-042` 5/19: We need someone senior on this, 新人搞不定。 — 新人 misheard as 私人/心人, dropped or translated; varied, genuine difficulty.
  - accepted, not needed: `zh-3-007`, `zh-3-039`, `zh-3-024`, `zh-3-006`
- **3 easy** (band 1-3/19)
  - `zh-3-001` 2/19: 我今天要加班, so I'll call you tomorrow. — Common clause 我今天要加班; nearly all models correct; easy.
  - `zh-3-033` 2/19: If you're free this weekend, 我们一起去爬山吧。 — Simple 我们一起去爬山吧 clause; few failures; natural and easy.
  - accepted, not needed: `zh-3-029`, `zh-3-009`, `zh-3-004`, `zh-3-018`, `zh-3-010`

### zh rejected (9)

- `zh-1a-007` (1a hard, 12/19): Three failing models agree on an odd 'kohul/kahul' with a trailing l; likely TTS artifact.
- `zh-1b-038` (1b hard, 11/19): Four failing models hear 路 as 'bu/blue/bo'; consensus suggests TTS said it wrong.
- `zh-1b-006` (1b easy, 2/19): Easy only because Chengdu is a well-known proper noun everyone spells the same.
- `zh-1b-043` (1b easy, 1/19): Easy only because Pudong is a trivial proper noun; not representative.
- `zh-1b-046` (1b easy, 1/19): Beijing/Shanghai are trivial proper nouns everyone writes the same.
- `zh-1b-036` (1b easy, 1/19): Easy only because Shenzhen is a trivial well-known proper noun.
- `zh-2a-033` (2a hard, 10/19): Swapping 门 for 'door' is unnatural; consistent 多尔 also hints TTS two-syllable reading.
- `zh-2a-029` (2a easy, 1/19): Plural 'chairs' with 几把 is unnatural; a bilingual would say chair or 椅子.
- `zh-2b-028` (2b hard, 6/19): All six failures agree on 'OK二'; R read as 'er' looks like a TTS artifact.

## es

- **1a hard** (band 8-16/19)
  - `es-1a-015` 13/19: Ayer the server crashed twice during the demo. — Sentence-initial 'Ayer' misheard many different ways (Iyer, Aye, Higher, dropped); genuine English-matrix difficulty.
  - `es-1a-012` 13/19: Pues, I think we should push the launch to next week. — Short discourse marker 'Pues' heard as boys/Buss/pwis or dropped; varied, genuine errors.
  - accepted, not needed: `es-1a-010`, `es-1a-009`, `es-1a-019`, `es-1a-029`
- **1a easy** (band 1-4/19)
  - `es-1a-006` 3/19: Por cierto, the invoice is still unpaid. — Common phrase 'Por cierto' mostly transcribed; only weak models or translation fail.
  - `es-1a-044` 3/19: Can you call me back in un ratito? — Natural trailing 'un ratito' mostly transcribed; only weak models garble it.
  - accepted, not needed: `es-1a-030`, `es-1a-016`, `es-1a-021`
- **1b hard** (band 8-16/19)
  - `es-1b-009` 9/19: Let's get sopes near the office after the sprint review. — Food term 'sopes' confused with soap/sopa/Sopez; varied genuine errors.
  - `es-1b-024` 8/19: Our team offsite is in Tepoztlán this spring. — Nahuatl place name 'Tepoztlán' spelled many wrong ways; genuine proper-noun difficulty.
  - accepted, not needed: `es-1b-050`, `es-1b-019`, `es-1b-014`, `es-1b-012`
- **1b easy** (band 1-4/19)
  - `es-1b-043` 3/19: Ask the licenciado to review the contract first. — 'licenciado' mostly transcribed; only weak models mangle it.
  - `es-1b-028` 3/19: We met the investors at a café in Chapultepec. — Famous place 'Chapultepec' mostly spelled right; weak models write Chapel Tipic.
  - accepted, not needed: `es-1b-040`, `es-1b-017`, `es-1b-030`, `es-1b-049`, `es-1b-003`
- **2a hard** (band 8-16/19)
  - `es-2a-045` 11/19: Llegué tarde a la junta porque había mucho traffic. — English 'traffic' pulled to Spanish 'tráfico'/'trafic'; genuine matrix-language normalization.
  - `es-2a-005` 10/19: Obviously el cliente quiere todo para ayer. — Some models translate 'Obviously' to 'Obviamente' while others hear English; genuine translation failure.
  - accepted, not needed: `es-2a-021`, `es-2a-003`, `es-2a-030`
- **2a easy** (band 1-4/19)
  - `es-2a-002` 2/19: Anyway, mañana revisamos el presupuesto con calma. — Sentence-initial 'Anyway' clear; only weak models drop it.
  - `es-2a-026` 2/19: Vamos a necesitar más chairs para la sala de juntas. — 'chairs' clear for most; one translation, one mishear.
  - accepted, not needed: `es-2a-039`, `es-2a-040`, `es-2a-015`, `es-2a-032`, `es-2a-041`
- **2b hard** (band 5-16/19)
  - `es-2b-049` 12/19: Le di like a la publicación del cliente. — Spanish-accented 'like a' merges into 'la ca'/'laca'; genuine integrated-loan difficulty.
  - `es-2b-037` 6/19: Necesito que me forwardees el correo del cliente. — Hispanized verb 'forwardees' spelled many ways; genuine morphological-integration difficulty.
  - accepted, not needed: `es-2b-009`
- **2b easy** (band 1-3/19)
  - `es-2b-021` 2/19: Mi manager no me aprobó las vacaciones. — 'manager' common loan, mostly correct; weak models garble.
  - `es-2b-011` 2/19: ¿Ya están listas las slides? — 'slides' common loan, mostly correct; weak models garble.
  - accepted, not needed: `es-2b-010`, `es-2b-041`, `es-2b-020`, `es-2b-050`, `es-2b-003`
- **3 hard** (band 4-16/19)
  - `es-3-001` 4/19: Si el cliente no paga a tiempo, we're pausing the project. — Spanish clause before English one garbled or swapped by several models; genuine switch.
  - `es-3-033` 4/19: I'm working from home today, porque mi carro no prende. — Spanish clause after English translated or garbled; genuine switch difficulty.
  - accepted, not needed: `es-3-012`, `es-3-031`, `es-3-049`, `es-3-021`
- **3 easy** (band 1-2/19)
  - `es-3-026` 2/19: I already sent the proposal, pero la directora todavía no contesta. — Clear Spanish clause; only weakest models fail.
  - `es-3-015` 2/19: Necesito que alguien revise el código, because I'm out tomorrow. — Clear Spanish clause; only weakest models fail.
  - accepted, not needed: `es-3-038`, `es-3-030`, `es-3-023`, `es-3-002`, `es-3-041`

### es rejected (9)

- `es-1a-049` (1a hard, 15/19): Failures converge on 'disastre' and passes are French 'désastre'; audio likely odd TTS rendition.
- `es-1a-003` (1a easy, 3/19): 'junta' is also an English word, so easiness comes from a trivial identical-spelling key.
- `es-1a-022` (1a easy, 3/19): Accepts 'reunion', identical to the English word; passes are just English spelling, trivial key.
- `es-1b-010` (1b hard, 9/19): All six failures agree on a /g/ onset 'gonchas'; suggests TTS pronounced it oddly.
- `es-2a-006` (2a hard, 13/19): Failures converge on 'Tumaro'; likely accented TTS rendition. 'Tomorrow te mando' also less natural.
- `es-2b-023` (2b hard, 12/19): Failures agree on an extra vowel (tárguete/targeto); likely TTS epenthesis, not genuine difficulty.
- `es-2b-028` (2b hard, 16/19): Three failures agree on 'picho'; likely TTS added a vowel, not genuine difficulty.
- `es-2b-047` (2b hard, 5/19): Failures are near-homophone 'checking' for 'check-in'; spelling edge case, not representative.
- `es-3-018` (3 hard, 4/19): One of four failures is 'supercansado', a valid RAE spelling; grading bug drops it below band.

## ja

- **1a hard** (band 11-16/19)
  - `ja-1a-003` 15/19: The 予算 for Q3 got cut again. — Word-final ん heard as 'yosang/yosong'; real Japanese nasal, genuinely hard for English-matrix ASR.
  - `ja-1a-037` 15/19: I need to stop by the 銀行. — ginkō misheard as ginkgo/gym/gimcon; genuine English-bias mishearing of a common noun.
  - accepted, not needed: `ja-1a-045`, `ja-1a-022`, `ja-1a-017`, `ja-1a-035`
- **1a easy** (band 6-9/19)
  - `ja-1a-008` 9/19: The 議事録 from Monday's meeting never got shared. — gijiroku garbled or translated; moderate, genuine difficulty for a business noun.
  - `ja-1a-023` 9/19: She did so much 残業 this month, it's insane. — zangyō near-misses (zangio, zonkyo) from weaker models; genuine moderate difficulty.
  - accepted, not needed: `ja-1a-044`, `ja-1a-020`, `ja-1a-036`, `ja-1a-031`
- **1b hard** (band 8-16/19)
  - `ja-1b-006` 13/19: 新宿 station is a maze during rush hour. — Devoiced final u gives Sinjuk/Sinduk; genuine Japanese pronunciation trait.
  - `ja-1b-043` 13/19: We always send お歳暮 to our biggest clients. — oseibo heard as osebo/osso buco; genuine long-vowel cultural term.
  - accepted, not needed: `ja-1b-045`, `ja-1b-024`
- **1b easy** (band 1-4/19)
  - `ja-1b-016` 3/19: The 飲み会 after work is mandatory, apparently. — nomikai is a known loan in English; only weak models miss it. Genuinely easy.
  - `ja-1b-001` 3/19: I just grabbed an おにぎり for lunch at my desk. — onigiri is a widely known food loanword; only weak models fail. Genuinely easy.
  - accepted, not needed: `ja-1b-003`, `ja-1b-004`
- **2a hard** (band 8-16/19)
  - `ja-2a-029` 13/19: クライアントの complaint、まだ対応してないの？ — Final t of complaint lost or split off as particle と; genuine consonant-cluster difficulty.
  - `ja-2a-033` 13/19: あの会議ほんとに awkward だったね。 — awkward rendered as オーコワード/大コアード; genuinely hard English word inside Japanese.
  - accepted, not needed: `ja-2a-036`, `ja-2a-050`
- **2a easy** (band 1-4/19)
  - `ja-2a-024` 2/19: うちの grandmother が来週遊びに来るの。 — grandmother is a clear katakana loan; only weak models miss. Genuinely easy.
  - `ja-2a-005` 2/19: Salary の交渉、来週あるんだよね。 — Salary/サラリー is an established loan; only weak models miss. Genuinely easy.
  - accepted, not needed: `ja-2a-045`, `ja-2a-015`, `ja-2a-031`, `ja-2a-006`
- **2b hard** (band 4-16/19)
  - `ja-2b-035` 5/19: テスト通ったら merge しちゃっていいよ。 — merge confused with slang マジ; genuine homophone trap in Japanese matrix.
  - `ja-2b-044` 4/19: FYI、明日オフィス閉まってます。 — FYI heard as FII/F I I; the ワイ glide is genuinely easy to lose.
  - accepted, not needed: `ja-2b-030`
- **2b easy** (band 1-2/19)
  - `ja-2b-046` 2/19: 明日の presentation、緊張する。 — presentation/プレゼンテーション is a standard loan; only weak models fail.
  - `ja-2b-041` 2/19: まず、チーム内で align しておきたいです。 — align/アライン is standard business Japanese; only weak models fail.
  - accepted, not needed: `ja-2b-047`, `ja-2b-008`, `ja-2b-050`, `ja-2b-026`, `ja-2b-012`
- **3 hard** (band 8-16/19)
  - `ja-3-039` 9/19: I'll send the contract tonight, 印鑑を押して返送してください。 — 返送 confused with homophone 変装, 印鑑 garbled; genuine clause-level switch difficulty.
  - `ja-3-022` 10/19: 引っ越しが終わったら、we should have everyone over for dinner. — Japanese-first clause garbled or dropped by many models; genuinely hard switch.
  - accepted, not needed: `ja-3-018`, `ja-3-043`
- **3 easy** (band 1-4/19)
  - `ja-3-037` 3/19: Don't worry about the invoice, 支払いはもう済んでます。 — Clean Japanese clause; only weak models fail (住んでます homophone). Genuinely easy.
  - `ja-3-004` 3/19: この不具合は再現できないので、can you send me the logs? — Clear Japanese-first clause; only weak models fail. Genuinely easy.
  - accepted, not needed: `ja-3-013`, `ja-3-030`, `ja-3-049`, `ja-3-026`, `ja-3-035`

### ja rejected (15)

- `ja-1a-011` (1a hard, 14/19): Five models agree on 'tanky' for tenki; vowel likely mispronounced by TTS.
- `ja-1a-038` (1a easy, 9/19): Failures shoes/Shu Zi/Schuze match Mandarin shùzì; TTS likely read kanji in Chinese.
- `ja-1b-014` (1b hard, 13/19): Four models agree on 'Tanako'; likely TTS vowel artifact, and key is a personal name.
- `ja-1b-050` (1b hard, 13/19): Failures Gai Shan/Gaishan match Mandarin gǎishàn; TTS read kanji in Chinese.
- `ja-1b-047` (1b hard, 14/19): Failures Xin Nian Hui match Mandarin xīnniánhuì; TTS read kanji in Chinese.
- `ja-1b-036` (1b easy, 3/19): Easy only because Yokohama/Akihabara are famous proper nouns everyone spells the same.
- `ja-1b-033` (1b easy, 3/19): Key is a place name spelled the same by everyone; easiness is trivial.
- `ja-1b-009` (1b easy, 2/19): Kyoto is a famous proper noun; easiness is trivial.
- `ja-2a-014` (2a hard, 15/19): Five failures wrote ブレックファースト, the standard katakana; accept list too strict.
- `ja-2a-038` (2a hard, 16/19): Failures wrote タイヤード, a valid katakana for tired (cf. タイヤ); grading too strict.
- `ja-2a-034` (2a hard, 10/19): Unnatural: bilinguals would say 山に行ってた, not 'mountain に'; flagged sentence.
- `ja-2a-017` (2a easy, 2/19): Promotion for job promotion is odd in Japanese (プロモーション means marketing); flagged naturalness.
- `ja-2b-043` (2b hard, 5/19): Strong models write SAP at audio start; likely clipped onset, an audio artifact not difficulty.
- `ja-3-044` (3 hard, 8/19): Accept list lacks 'ikou' (valid romanization one model wrote); fail count sits at band edge.
- `ja-3-010` (3 hard, 13/19): Many models hear 'ume' (梅) for ame; TTS likely mispronounced 雨.
