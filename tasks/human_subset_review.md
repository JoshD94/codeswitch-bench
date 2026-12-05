# Human recording set: review

TTS audio, no language hint, the 21 models with all 1,250 tasks graded; fail count = models failing the adjudicated grade (lenient where no adjudication). Bands are fail counts out of 21. Default HARD band 40-85% of models (above that is mostly TTS or key artifacts) and EASY band at least 1 model up to 25% (0 excluded). When a band has fewer than 6 tasks in a language/category cell, HARD's lower bound drops (not below 15%) and EASY's upper bound rises (not above 45%) until it has 6, keeping EASY's top at least 2 below HARD's bottom. Where even that leaves EASY short (1a in ko and ja, where every task is hard), EASY starts at the cell's lowest fail count and widens upward to 6 tasks, and HARD starts 2 above it. Candidates are ranked by distance to the band median, then Wispr Flow coverage (human_subset_v1), then a seeded shuffle; every candidate was reviewed by hand (sentence, keys, accept lists, model transcripts) and rejected for TTS artifacts, bad or over-strict keys, missing accept spellings, unnatural sentences or trivial keys. Per slot the 2 best accepted candidates are taken, the second preferring a new key position and domain.

## id

- **1a hard** (band 9-17/21)
  - `id-1a-016` 13/21: The rapat got moved to three o'clock. — rapat snapped to English 'report/repair' in an English frame; genuine.
  - `id-1a-023` 13/21: Please double check the jumlah on the second invoice. — jumlah written as 'jumla/Joomla'; models don't know the word's -h spelling.
  - accepted, not needed: `id-1a-045`, `id-1a-005`, `id-1a-024`, `id-1a-017`, `id-1a-040`, `id-1a-037`
- **1a easy** (band 1-6/21)
  - `id-1a-015` 6/21: Our pelanggan keep asking for a mobile app. — Real Indonesian noun; failures are near-miss spellings (pelangan, palangan); natural, fairly easy.
  - `id-1a-048` 6/21: Remember to lock the office door, jangan lupa. — Common tag phrase jangan lupa; natural, mostly recognised.
  - accepted, not needed: `id-1a-049`, `id-1a-012`, `id-1a-004`, `id-1a-013`, `id-1a-001`, `id-1a-020`, `id-1a-032`, `id-1a-035`, `id-1a-044`
- **1b hard** (band 9-17/21)
  - `id-1b-038` 15/21: My mom can't make it this Sunday, she has arisan. — Culture term arisan heard as 'a reason'; genuine.
  - `id-1b-032` 15/21: The client's headquarters moved to Kuningan last month. — Jakarta district Kuningan pulled to Cunningham/Königin; genuine named-entity difficulty.
  - accepted, not needed: `id-1b-023`, `id-1b-026`, `id-1b-007`, `id-1b-046`, `id-1b-044`
- **1b easy** (band 1-5/21)
  - `id-1b-014` 3/21: We celebrated closing the deal with sate padang. — sate padang mostly recognised; only weak models fail.
  - `id-1b-036` 3/21: The shipment is stuck at Tanjung Priok again. — Port name Tanjung Priok known to strong models; weak models mangle it.
  - accepted, not needed: `id-1b-015`, `id-1b-050`, `id-1b-004`, `id-1b-018`
- **2a hard** (band 9-17/21)
  - `id-2a-007` 9/21: Angry banget dia pas klien batalin kontraknya. — Accented 'angry' inside Indonesian gets Indonesianised (Anggri); realistic Jaksel difficulty.
  - `id-2a-005` 9/21: Aku hungry banget, belum makan dari pagi. — 'hungry' Indonesianised as hanggri by several models; natural Jaksel sentence.
  - accepted, not needed: `id-2a-011`
- **2a easy** (band 1-5/21)
  - `id-2a-003` 2/21: Slowly aja jelasinnya, aku belum paham alurnya. — Common English adverb in Jaksel phrase; nearly all models get it.
  - `id-2a-036` 2/21: Aku nggak bisa ikut rapat, anakku lagi sakit di hospital. — Common English word hospital; easy, one model translates to rumah sakit.
  - accepted, not needed: `id-2a-006`, `id-2a-020`, `id-2a-002`, `id-2a-018`
- **2b hard** (band 9-17/21)
  - `id-2b-032` 12/21: Tolong di-remind lagi timnya soal laporan mingguan. — di-remind with weak final d read as 'diremain'; realistic affix+accent difficulty.
  - `id-2b-026` 13/21: Gue udah nge-chat dia dari pagi tapi belum dibales. — nge- prefix on 'chat' gives necat/ngecek; genuine affixed-loan difficulty.
  - accepted, not needed: `id-2b-016`, `id-2b-008`, `id-2b-034`, `id-2b-023`
- **2b easy** (band 1-5/21)
  - `id-2b-024` 3/21: Progress-nya gimana, udah sampai mana sekarang? — progress + -nya is a very common loan; only weak models fail.
  - `id-2b-017` 3/21: File-nya udah aku upload ke drive kantor. — upload is a frequent loan; easy for most models.
  - accepted, not needed: `id-2b-004`, `id-2b-033`, `id-2b-009`, `id-2b-037`
- **3 hard** (band 6-17/21)
  - `id-3-016` 7/21: Tiketnya udah aku pesan, you just need to show up at the airport. — Indonesian clause dropped or garbled before English; genuine switch difficulty.
  - `id-3-005` 6/21: Harganya kemahalan, so let's look for another vendor. — Affixed Indonesian words mis-segmented (ka mahalan); one model translates; genuine.
  - accepted, not needed: `id-3-017`, `id-3-001`, `id-3-025`, `id-3-013`, `id-3-036`
- **3 easy** (band 1-4/21)
  - `id-3-018` 4/21: Ruang rapatnya kecil banget, so let's book the bigger one. — Everyday Indonesian words; only weak models and one 'Room' translation fail.
  - `id-3-035` 4/21: I can't find the receipt, kayaknya ketinggalan di mobil. — Common words; mobil vs 'mobile' only trips weaker models.
  - accepted, not needed: `id-3-043`, `id-3-047`, `id-3-034`, `id-3-020`, `id-3-021`, `id-3-011`

### id rejected (10)

- `id-1b-030` (1b easy, 3/21): Easy only because Surabaya is a famous city name spelled the same everywhere.
- `id-1b-024` (1b easy, 3/21): Easy only because Yogyakarta is a famous proper noun; trivial key.
- `id-2a-010` (2a hard, 10/21): Failing models agree on 'forget'; likely TTS/grammar ambiguity, not code-switch difficulty.
- `id-2a-009` (2a hard, 11/21): 'Kitchen kantor' is forced (natives say dapur/pantry); failures agree on one 'Kicin' form.
- `id-2a-016` (2a hard, 14/21): 'envelope' unnatural where natives say amplop; failures agree on 'on flop' form.
- `id-2a-015` (2a hard, 17/21): Two failing models agree on 'latih', suggesting TTS read 'late' Indonesian-style; sits at band ceiling.
- `id-2a-028` (2a easy, 2/21): 'tanya ke neighbor' sounds forced; natives say tetangga.
- `id-2b-006` (2b hard, 11/21): Failures hinge on nge- merging with preceding 'tolong'; models got 'review' itself.
- `id-2b-031` (2b hard, 16/21): Two models agree on odd 'WWFH'; likely TTS letter-name artifact, formatting-level failure.
- `id-2b-015` (2b easy, 3/21): Key is an acronym written identically in both languages; trivially easy.

## ko

- **1a hard** (band 11-17/21)
  - `ko-1a-016` 14/21: His 전화번호 isn't in the company directory. — Connected-speech 전화번호 heard as 'Tonabono' or translated to 'phone number'; genuine code-switch loss, key fine.
  - `ko-1a-040` 14/21: Don't forget to bring your 여권. — 여권 vowel ㅓ heard variously (yokgwan, yakuan, yukwon); varied phonetic misses, no shared TTS artifact.
  - accepted, not needed: `ko-1a-020`, `ko-1a-036`, `ko-1a-015`, `ko-1a-004`, `ko-1a-025`, `ko-1a-046`, `ko-1a-006`, `ko-1a-008`, `ko-1a-037`, `ko-1a-047`, `ko-1a-019`
- **1a easy** (band 4-9/21)
  - `ko-1a-033` 8/21: I'm so tired, all this 야근 is killing me. — Common office word; failures are rough phonetic spellings (yagan, yoga) while strong models get it.
  - `ko-1a-038` 8/21: The whole team is still waiting on your 답장. — Failures vary (tap zone, top down, tapzung); moderate genuine difficulty.
  - accepted, not needed: `ko-1a-029`, `ko-1a-017`
- **1b hard** (band 9-17/21)
  - `ko-1b-007` 12/21: My mom always makes 미역국 on my birthday. — 미역국 heard as bi-/me look; b-hearing is natural Korean initial denasalization, not a TTS glitch.
  - `ko-1b-013` 12/21: We had 감자탕 at two a.m. after the deadline. — Food term gets varied mangled romanizations and mishearings; genuine difficulty for a cultural noun.
  - accepted, not needed: `ko-1b-001`, `ko-1b-011`, `ko-1b-014`
- **1b easy** (band 1-5/21)
  - `ko-1b-022` 3/21: My cousin runs a café in 성수동. — Known Seoul neighborhood; only weak models stumble, with varied errors.
  - `ko-1b-016` 3/21: I booked a hotel in 강남 for the client visit. — Very well-known place name; few failures, all from weaker models; representative easy case.
  - accepted, not needed: `ko-1b-017`, `ko-1b-018`
- **2a hard** (band 9-17/21)
  - `ko-2a-030` 12/21: 솔직히 그 사람 behavior가 좀 이상하지 않아? — English word in Korean frame gets h-dropped or garbled Hangul (비에이비어, 비하비워); genuine.
  - `ko-2a-007` 9/21: Contract 조건이 좀 이상한 것 같아요. — Models drift to 컨트롤트, 콘서트 and similar; real lexical confusion, not spelling noise.
  - accepted, not needed: `ko-2a-049`
- **2a easy** (band 1-5/21)
  - `ko-2a-010` 4/21: Neighborhood가 조용해서 이사 오길 진짜 잘했어. — Weaker models produce 네이버 푸드, 레이버 후드; genuine mishearings, strong models pass.
  - `ko-2a-039` 4/21: 이 일정이면 솔직히 말해서 거의 impossible이에요. — Few failures, varied garbling; strong models write it cleanly; representative easy.
  - accepted, not needed: `ko-2a-050`, `ko-2a-016`
- **2b hard** (band 5-17/21)
  - `ko-2b-010` 8/21: 그 건은 제가 follow up 할게요. — Models lose the 'up' (팔로우할게요, 팔로워); real particle/word-boundary difficulty.
  - `ko-2b-005` 5/21: 이번 deadline은 진짜 너무 빡빡한 것 같아요. — Particle liaison merges with loanword (데드라이는) and 헤드라인 swap; genuine code-switch boundary error.
- **2b easy** (band 1-3/21)
  - `ko-2b-046` 2/21: 이 기능 spec 다시 정리해 주세요. — Established loanword 스펙; only Latin-only/Chinese models fail; representative easy.
  - `ko-2b-006` 2/21: 갑자기 비 와서 오늘 저녁 약속 cancel됐어. — Everyday loanword 캔슬; only weak models fail; natural sentence.
  - accepted, not needed: `ko-2b-001`, `ko-2b-047`, `ko-2b-033`, `ko-2b-020`, `ko-2b-030`
- **3 hard** (band 6-17/21)
  - `ko-3-001` 7/21: 보고서 초안은 다 썼는데, I still need the numbers from finance. — Korean-first clause dropped by several models or 초안 misheard; genuine.
  - `ko-3-022` 7/21: 면접 결과 나왔어, and they want a second round. — Sentence-initial Korean switch: empty output, translation, 연습 for 면접, clipped onset; genuine language-ID trouble.
  - accepted, not needed: `ko-3-045`, `ko-3-021`, `ko-3-015`, `ko-3-006`, `ko-3-031`, `ko-3-028`
- **3 easy** (band 1-4/21)
  - `ko-3-041` 2/21: My mom is visiting this week, 그래서 금요일 동창회는 못 가. — Common Korean words; only weak models fail; natural mixed sentence.
  - `ko-3-017` 2/21: 발표 자료 아직 못 받았는데, did you upload it somewhere? — Easy clause; one strong model drops 발표, otherwise clean.
  - accepted, not needed: `ko-3-025`, `ko-3-037`, `ko-3-040`, `ko-3-027`, `ko-3-026`, `ko-3-007`

### ko rejected (23)

- `ko-1a-009` (1a hard, 13/21): Several failures are near-correct romanizations (Yeongsujeong, yong sujeong, young sujung); grading strictness, not difficulty.
- `ko-1a-030` (1a easy, 8/21): Most failures add a trailing h/l/r sound (choose ho, choose hole, chsul, chusor); likely TTS artifact.
- `ko-1a-035` (1a easy, 7/21): Three failures share a 't' onset (Tomshim, Tomshin, tomition); suggests TTS pronounced ㅈ oddly.
- `ko-1b-026` (1b hard, 11/21): Four failures hear 대구 as Pegu/Peku/pegru; likely TTS artifact; Seoul key is trivial.
- `ko-1b-037` (1b hard, 11/21): Two failures write 'mangne', the valid assimilated pronunciation of 막내; accept list too strict.
- `ko-1b-024` (1b hard, 10/21): Five failing models agree on 't' onset form (Tongeton/Tungetton); likely TTS mispronunciation of 청.
- `ko-1b-009` (1b hard, 10/21): Failing 'nengmyeon'/'Nengmyun' are common valid spellings (ㅐ/ㅔ merged); grading bug.
- `ko-1b-015` (1b hard, 9/21): Four models agree on inserted L (Plusan, Pluzan, Plouzan); clear TTS mispronunciation.
- `ko-1b-048` (1b easy, 2/21): Soju is an English dictionary loanword written the same everywhere; trivial key.
- `ko-1b-035` (1b easy, 1/21): Oppa is a globally known loanword; only a Latin-only model fails; trivial key.
- `ko-2a-017` (2a hard, 11/21): Failures are only 텍스 vs 택스, identical sounds in modern Korean; grading strictness.
- `ko-2a-015` (2a hard, 10/21): Failures write 쉐어홀더스, the very common spelling of shareholders; accept list missing it.
- `ko-2a-022` (2a hard, 10/21): Accept list misses common Hangul spelling 컨클루션 written by two failing models; real fails drop below band.
- `ko-2a-006` (2a hard, 13/21): No fixed Hangul spelling; failures are spelling variants (아카운텐트, 아카운튼트); accept list too narrow.
- `ko-2a-028` (2a easy, 4/21): Failures mostly 미니트 (singular/plural spelling) for meeting minutes; grading strictness.
- `ko-2a-011` (2a easy, 4/21): 호스피털 is a standard transliteration missing from accept list; sentence also slightly forced.
- `ko-2a-040` (2a easy, 4/21): Main failure 럭이지 sounds identical to 러기지 by liaison; orthographic grading artifact.
- `ko-2b-003` (2b hard, 7/21): Three failures write 컴펌, same pronunciation as 컨펌 by assimilation; spelling noise.
- `ko-2b-038` (2b hard, 6/21): All Hangul failures are 팬딩 vs 펜딩, merged vowels; spelling noise.
- `ko-2b-031` (2b hard, 5/21): Failures are colloquial spellings 웍샵/워샵 of an established loanword; grading strictness.
- `ko-2b-043` (2b hard, 5/21): Acronym key: letter-by-letter 에이에스에이피 is valid but rejected; ambiguous edge case.
- `ko-2b-014` (2b hard, 9/21): Three models agree on 어프로브; likely TTS vowel artifact or unlisted variant.
- `ko-3-036` (3 hard, 7/21): Two vendors agree on odd 부자자 for 투자자; likely TTS onset artifact, band depends on it.

## zh

- **1a hard** (band 9-17/21)
  - `zh-1a-028` 13/21: For this trip my 预算 is pretty tight. — Varied genuine misses (yuxuan, Yuswan, U Swan, U.S. wind); 预算 is a real mid-sentence noun switch.
  - `zh-1a-035` 12/21: I'm so hungry, let's go 吃饭. — Natural 'let's go 吃饭'; models scatter (true fun, c'est fine, dropped), so difficulty is genuine.
  - accepted, not needed: `zh-1a-031`, `zh-1a-047`, `zh-1a-018`, `zh-1a-050`, `zh-1a-039`, `zh-1a-016`
- **1a easy** (band 1-5/21)
  - `zh-1a-040` 4/21: Hold on, let me check my 日历. — Common word 日历, only a few models slip (日语, early); genuinely easy.
  - `zh-1a-038` 4/21: Honestly our team needs a bigger 办公室. — 办公室 mostly transcribed; few phonetic slips; natural and easy.
  - accepted, not needed: `zh-1a-002`, `zh-1a-045`, `zh-1a-030`, `zh-1a-011`
- **1b hard** (band 9-17/21)
  - `zh-1b-044` 12/21: Everyone at Baidu seems to rent near 西二旗. — 西二旗 heard as CRT/CR7/C2, natural English letter mapping of xi-er; genuinely hard.
  - `zh-1b-002` 12/21: 煎饼果子 is my go-to breakfast before standup. — Four-syllable 煎饼果子 garbled in many ways; genuinely hard culture term.
  - accepted, not needed: `zh-1b-003`, `zh-1b-010`, `zh-1b-027`, `zh-1b-023`, `zh-1b-021`, `zh-1b-012`
- **1b easy** (band 1-5/21)
  - `zh-1b-042` 4/21: A lot of Korean companies have offices in 望京. — Less-known Beijing district; varied misses (Wong Jing, Guangdong, Wangjin), easy but genuine.
  - `zh-1b-020` 4/21: The client sent us a whole box of 月饼 for Mid-Autumn. — Natural cultural noun; most models write yuebing or 月饼, misses are translation or garble, genuinely easy.
  - accepted, not needed: `zh-1b-047`, `zh-1b-018`, `zh-1b-026`, `zh-1b-011`, `zh-1b-015`, `zh-1b-030`
- **2a hard** (band 4-17/21)
  - `zh-2a-009` 4/21: Airport 那边堵车特别严重。 — Airport misheard as AirPods or translated to 机场; natural overseas-Chinese switch.
  - `zh-2a-030` 4/21: 这个 neighborhood 晚上挺安全的。 — Chinese models transliterate neighborhood into characters (内部队, 那博候): genuine code-switch difficulty.
  - accepted, not needed: `zh-2a-015`, `zh-2a-011`, `zh-2a-036`
- **2a easy** (band 1-2/21)
  - `zh-2a-008` 1/21: Password 我又忘了，怎么办？ — Password is a very common switch; only one weak model fails.
  - `zh-2a-049` 1/21: 我们公司的年会在 hotel 办。 — hotel common in Chinese speech; nearly all models get it.
  - accepted, not needed: `zh-2a-041`, `zh-2a-023`, `zh-2a-028`, `zh-2a-046`
- **2b hard** (band 4-17/21)
  - `zh-2b-022` 7/21: 我们下午 sync 一下进度。 — sync misheard as think or garbled; very natural workplace switch, genuinely confusable.
  - `zh-2b-046` 5/21: Quota 这个季度完成了吗？ — Quota misheard as Quote/Quora/quoter in varied ways; natural sales phrasing.
  - accepted, not needed: `zh-2b-013`, `zh-2b-021`, `zh-2b-042`
- **2b easy** (band 1-2/21)
  - `zh-2b-031` 1/21: 我晚上要 debug 一下这个接口。 — debug is a standard tech switch; only weakest model fails; easy.
  - `zh-2b-038` 1/21: 这个方案我觉得不太 make sense。 — 不太 make sense is a very common switch; easy.
  - accepted, not needed: `zh-2b-034`, `zh-2b-007`, `zh-2b-045`, `zh-2b-020`, `zh-2b-037`
- **3 hard** (band 6-17/21)
  - `zh-3-007` 7/21: 我还没吃午饭, let's grab food after this call. — English-biased models hear 我还没 as 'Well, I may'; genuine language-ID failure at start.
  - `zh-3-024` 7/21: 期中考试考砸了, I really need to study harder. — 期中 written as homophone 其中 by several models; genuine 同音字 difficulty.
  - accepted, not needed: `zh-3-006`, `zh-3-015`, `zh-3-008`, `zh-3-048`, `zh-3-005`
- **3 easy** (band 1-4/21)
  - `zh-3-001` 2/21: 我今天要加班, so I'll call you tomorrow. — Common clause 我今天要加班; nearly all models correct; easy.
  - `zh-3-033` 2/21: If you're free this weekend, 我们一起去爬山吧。 — Simple 我们一起去爬山吧 clause; few failures; natural and easy.
  - accepted, not needed: `zh-3-029`, `zh-3-009`, `zh-3-004`, `zh-3-018`, `zh-3-010`

### zh rejected (13)

- `zh-1a-012` (1a hard, 13/21): Four failing models agree on an inserted L (Balko, Balgau, Bulgar, Bll go): likely TTS mispronunciation of 报告.
- `zh-1a-007` (1a hard, 14/21): Three failing models agree on an odd 'kohul/kahul' with a trailing l; likely TTS artifact.
- `zh-1a-013` (1a easy, 1/21): Trivially easy: passes just write the English word 'Mama', so the key tests nothing.
- `zh-1b-038` (1b hard, 13/21): Four failing models hear 路 as 'bu/blue/bo'; consensus suggests TTS said it wrong.
- `zh-1b-008` (1b easy, 4/21): Famous place name (Zhongguancun, China's tech hub) with a fixed romanization; easiness comes from the name.
- `zh-1b-006` (1b easy, 2/21): Easy only because Chengdu is a well-known proper noun everyone spells the same.
- `zh-1b-043` (1b easy, 1/21): Easy only because Pudong is a trivial proper noun; not representative.
- `zh-1b-046` (1b easy, 1/21): Beijing/Shanghai are trivial proper nouns everyone writes the same.
- `zh-1b-036` (1b easy, 1/21): Easy only because Shenzhen is a trivial well-known proper noun.
- `zh-2a-017` (2a hard, 4/21): Bare 'Stocks' opening a Chinese sentence is unnatural; fails are weak (Stox, Starks, omnilingual garble).
- `zh-2a-033` (2a hard, 10/21): Swapping 门 for 'door' is unnatural; consistent 多尔 also hints TTS two-syllable reading.
- `zh-2a-029` (2a easy, 1/21): Plural 'chairs' with 几把 is unnatural; a bilingual would say chair or 椅子.
- `zh-2b-028` (2b hard, 8/21): All six failures agree on 'OK二'; R read as 'er' looks like a TTS artifact.

## es

- **1a hard** (band 9-17/21)
  - `es-1a-019` 14/21: Can you grab the llaves before you leave the office? — Models don't map Spanish 'll' to /y/; write phonetic yaves/yavis. Real orthography gap.
  - `es-1a-015` 13/21: Ayer the server crashed twice during the demo. — Sentence-initial 'Ayer' misheard many different ways (Iyer, Aye, Higher, dropped); genuine English-matrix difficulty.
  - accepted, not needed: `es-1a-029`, `es-1a-012`, `es-1a-010`, `es-1a-009`, `es-1a-024`
- **1a easy** (band 1-5/21)
  - `es-1a-035` 4/21: I think we should ask the client for more tiempo. — Common word; only weak non-English-centric models miss it (dimple); 17 of 21 pass.
  - `es-1a-031` 4/21: Right in the middle of the demo my computadora froze. — Clear noun swap in English frame; only weak models fail with varied phonetic guesses.
  - accepted, not needed: `es-1a-026`, `es-1a-039`, `es-1a-036`, `es-1a-028`, `es-1a-005`, `es-1a-006`, `es-1a-030`, `es-1a-044`, `es-1a-016`, `es-1a-021`
- **1b hard** (band 9-17/21)
  - `es-1b-050` 10/21: I'm going to the tianguis to grab lunch. — 'tianguis' unfamiliar; models write tiangis/thiangis/Tianshan. Genuine vocabulary gap.
  - `es-1b-014` 10/21: We should cater chiles en nogada for the client dinner. — Multiword dish; English models turn 'en' into 'and' and garble nogada. Genuine.
  - accepted, not needed: `es-1b-009`, `es-1b-042`, `es-1b-012`
- **1b easy** (band 1-5/21)
  - `es-1b-043` 3/21: Ask the licenciado to review the contract first. — 'licenciado' mostly transcribed; only weak models mangle it.
  - `es-1b-028` 3/21: We met the investors at a café in Chapultepec. — Famous place 'Chapultepec' mostly spelled right; weak models write Chapel Tipic.
  - accepted, not needed: `es-1b-040`, `es-1b-017`, `es-1b-030`, `es-1b-049`, `es-1b-003`
- **2a hard** (band 8-17/21)
  - `es-2a-045` 12/21: Llegué tarde a la junta porque había mucho traffic. — English 'traffic' pulled to Spanish 'tráfico'/'trafic'; genuine matrix-language normalization.
  - `es-2a-021` 11/21: Tengo que ir al bank antes de que cierre. — 'bank' translated to banco or spelled banc inside Spanish; genuine matrix pull.
  - accepted, not needed: `es-2a-005`, `es-2a-003`, `es-2a-030`
- **2a easy** (band 1-5/21)
  - `es-2a-002` 2/21: Anyway, mañana revisamos el presupuesto con calma. — Sentence-initial 'Anyway' clear; only weak models drop it.
  - `es-2a-026` 2/21: Vamos a necesitar más chairs para la sala de juntas. — 'chairs' clear for most; one translation, one mishear.
  - accepted, not needed: `es-2a-039`, `es-2a-040`, `es-2a-015`, `es-2a-032`, `es-2a-041`
- **2b hard** (band 5-17/21)
  - `es-2b-037` 6/21: Necesito que me forwardees el correo del cliente. — Hispanized verb 'forwardees' spelled many ways; genuine morphological-integration difficulty.
  - `es-2b-009` 6/21: Hagamos una call rápida a las tres. — Accented 'call' mapped to Spanish 'col'/'cola'; genuine matrix-LM pull.
  - accepted, not needed: `es-2b-049`
- **2b easy** (band 1-3/21)
  - `es-2b-021` 2/21: Mi manager no me aprobó las vacaciones. — 'manager' common loan, mostly correct; weak models garble.
  - `es-2b-011` 2/21: ¿Ya están listas las slides? — 'slides' common loan, mostly correct; weak models garble.
  - accepted, not needed: `es-2b-010`, `es-2b-041`, `es-2b-020`, `es-2b-050`, `es-2b-003`
- **3 hard** (band 4-17/21)
  - `es-3-020` 4/21: Ya se acabó el café en la cocina, can someone order more? — Genuine language-switch failures: one model drops the whole Spanish clause, others garble it; accept list allows acabo.
  - `es-3-049` 4/21: The app crashed during the pitch, qué vergüenza con el cliente nuevo. — Long Spanish clause after English mangled (Gwensaco); genuine switch difficulty.
  - accepted, not needed: `es-3-001`, `es-3-033`, `es-3-012`, `es-3-031`, `es-3-021`
- **3 easy** (band 1-2/21)
  - `es-3-026` 2/21: I already sent the proposal, pero la directora todavía no contesta. — Clear Spanish clause; only weakest models fail.
  - `es-3-015` 2/21: Necesito que alguien revise el código, because I'm out tomorrow. — Clear Spanish clause; only weakest models fail.
  - accepted, not needed: `es-3-038`, `es-3-030`, `es-3-023`, `es-3-002`, `es-3-041`

### es rejected (9)

- `es-1a-049` (1a hard, 17/21): Failures converge on 'disastre' and passes are French 'désastre'; audio likely odd TTS rendition.
- `es-1a-003` (1a easy, 3/21): 'junta' is also an English word, so easiness comes from a trivial identical-spelling key.
- `es-1a-022` (1a easy, 3/21): Accepts 'reunion', identical to the English word; passes are just English spelling, trivial key.
- `es-1b-010` (1b hard, 9/21): All six failures agree on a /g/ onset 'gonchas'; suggests TTS pronounced it oddly.
- `es-2a-006` (2a hard, 14/21): Failures converge on 'Tumaro'; likely accented TTS rendition. 'Tomorrow te mando' also less natural.
- `es-2b-027` (2b hard, 6/21): TTS artifact: Spanish voice read ll as y, failing models agree on 'royback'; a bilingual would say rollback.
- `es-2b-047` (2b hard, 5/21): Failures are near-homophone 'checking' for 'check-in'; spelling edge case, not representative.
- `es-2b-023` (2b hard, 14/21): Failures agree on an extra vowel (tárguete/targeto); likely TTS epenthesis, not genuine difficulty.
- `es-3-018` (3 hard, 6/21): One of four failures is 'supercansado', a valid RAE spelling; grading bug drops it below band.

## ja

- **1a hard** (band 11-17/21)
  - `ja-1a-003` 15/21: The 予算 for Q3 got cut again. — Word-final ん heard as 'yosang/yosong'; real Japanese nasal, genuinely hard for English-matrix ASR.
  - `ja-1a-015` 15/21: Grab your 傘, it's pouring outside. — Short Japanese word in English frame; models anglicize to casa/cassa. Genuine romanization and recognition difficulty.
  - accepted, not needed: `ja-1a-049`, `ja-1a-037`, `ja-1a-045`, `ja-1a-022`
- **1a easy** (band 6-9/21)
  - `ja-1a-008` 9/21: The 議事録 from Monday's meeting never got shared. — gijiroku garbled or translated; moderate, genuine difficulty for a business noun.
  - `ja-1a-023` 9/21: She did so much 残業 this month, it's insane. — zangyō near-misses (zangio, zonkyo) from weaker models; genuine moderate difficulty.
  - accepted, not needed: `ja-1a-044`, `ja-1a-020`, `ja-1a-036`, `ja-1a-009`
- **1b hard** (band 9-17/21)
  - `ja-1b-045` 14/21: I picked up an 駅弁 for the train ride to Nagoya. — ekiben heard as ikiben/icky bend; genuine e/i confusion on a cultural term.
  - `ja-1b-006` 15/21: 新宿 station is a maze during rush hour. — Devoiced final u gives Sinjuk/Sinduk; genuine Japanese pronunciation trait.
  - accepted, not needed: `ja-1b-043`, `ja-1b-024`
- **1b easy** (band 1-5/21)
  - `ja-1b-016` 3/21: The 飲み会 after work is mandatory, apparently. — nomikai is a known loan in English; only weak models miss it. Genuinely easy.
  - `ja-1b-001` 3/21: I just grabbed an おにぎり for lunch at my desk. — onigiri is a widely known food loanword; only weak models fail. Genuinely easy.
  - accepted, not needed: `ja-1b-003`, `ja-1b-004`
- **2a hard** (band 9-17/21)
  - `ja-2a-029` 13/21: クライアントの complaint、まだ対応してないの？ — Final t of complaint lost or split off as particle と; genuine consonant-cluster difficulty.
  - `ja-2a-046` 9/21: このアプリ、ログインするたびに落ちるの、weird。 — Trailing English tag misheard as wild/weed/garbled katakana; varied genuine failures.
  - accepted, not needed: `ja-2a-040`, `ja-2a-033`, `ja-2a-036`, `ja-2a-050`
- **2a easy** (band 1-5/21)
  - `ja-2a-012` 3/21: Revenue が先月より二割も落ちてる。 — Most models get レベニュー; failures are garbage or truncation. Fair easy item, non-trivial key.
  - `ja-2a-032` 3/21: 明日は dentist に行くから午後休みます。 — Mostly correct デンティスト; failures are garbled, truncated or translated. Fair easy item.
  - accepted, not needed: `ja-2a-001`, `ja-2a-020`, `ja-2a-030`, `ja-2a-024`, `ja-2a-045`, `ja-2a-005`, `ja-2a-015`, `ja-2a-031`, `ja-2a-006`
- **2b hard** (band 4-17/21)
  - `ja-2b-035` 5/21: テスト通ったら merge しちゃっていいよ。 — merge confused with slang マジ; genuine homophone trap in Japanese matrix.
  - `ja-2b-044` 6/21: FYI、明日オフィス閉まってます。 — FYI heard as FII/F I I; the ワイ glide is genuinely easy to lose.
  - accepted, not needed: `ja-2b-030`
- **2b easy** (band 1-2/21)
  - `ja-2b-046` 2/21: 明日の presentation、緊張する。 — presentation/プレゼンテーション is a standard loan; only weak models fail.
  - `ja-2b-041` 2/21: まず、チーム内で align しておきたいです。 — align/アライン is standard business Japanese; only weak models fail.
  - accepted, not needed: `ja-2b-047`, `ja-2b-008`, `ja-2b-050`, `ja-2b-026`, `ja-2b-012`
- **3 hard** (band 8-17/21)
  - `ja-3-039` 9/21: I'll send the contract tonight, 印鑑を押して返送してください。 — 返送 confused with homophone 変装, 印鑑 garbled; genuine clause-level switch difficulty.
  - `ja-3-034` 9/21: The new hire seems great, すごく真面目だし。 — English-first switch to Japanese clause; models drop, translate or garble it. Genuinely hard.
  - accepted, not needed: `ja-3-022`, `ja-3-018`, `ja-3-043`, `ja-3-029`
- **3 easy** (band 1-5/21)
  - `ja-3-011` 3/21: 新しい担当者が決まったら、I'll introduce you over email. — Japanese-first clause mostly transcribed correctly; failures are garbage, translation or romaji. Fair easy item.
  - `ja-3-049` 3/21: I need more coffee, 昨日ほとんど寝てないんだよね。 — Everyday words 昨日/寝てない; failures are translation or weak models.
  - accepted, not needed: `ja-3-037`, `ja-3-013`, `ja-3-004`, `ja-3-030`, `ja-3-026`, `ja-3-035`

### ja rejected (20)

- `ja-1a-014` (1a hard, 15/21): Four failing models agree on 'uriaga' ending; likely TTS vowel artifact, not genuine difficulty.
- `ja-1a-011` (1a hard, 16/21): Five models agree on 'tanky' for tenki; vowel likely mispronounced by TTS.
- `ja-1a-021` (1a hard, 16/21): Korean 출장 and trailing l/r (shootjol, shuchor) suggest Korean-ish TTS reading; artifact risk.
- `ja-1a-030` (1a hard, 14/21): Two models output Korean 발표/hapbyeo, hinting TTS accent; 'hapyo' failing is near-valid, key strict.
- `ja-1a-038` (1a hard, 11/21): Failures shoes/Shu Zi/Schuze match Mandarin shùzì; TTS likely read kanji in Chinese.
- `ja-1b-047` (1b hard, 14/21): Failures Xin Nian Hui match Mandarin xīnniánhuì; TTS read kanji in Chinese.
- `ja-1b-014` (1b hard, 15/21): Four models agree on 'Tanako'; likely TTS vowel artifact, and key is a personal name.
- `ja-1b-050` (1b hard, 15/21): Failures Gai Shan/Gaishan match Mandarin gǎishàn; TTS read kanji in Chinese.
- `ja-1b-036` (1b easy, 3/21): Easy only because Yokohama/Akihabara are famous proper nouns everyone spells the same.
- `ja-1b-033` (1b easy, 3/21): Key is a place name spelled the same by everyone; easiness is trivial.
- `ja-1b-009` (1b easy, 2/21): Kyoto is a famous proper noun; easiness is trivial.
- `ja-2a-034` (2a hard, 12/21): Unnatural: bilinguals would say 山に行ってた, not 'mountain に'; flagged sentence.
- `ja-2a-035` (2a hard, 11/21): Grading bug: standard katakana エグゾーステッド written by several failers is missing from accept_translit.
- `ja-2a-010` (2a hard, 9/21): Grading bug: common katakana イエスタデー missing from accept; most failers wrote it. Also 昨日 more natural.
- `ja-2a-047` (2a hard, 9/21): Katakana ボーリング vs ボウリング (bowling) ambiguity makes grading arbitrary, not real ASR difficulty.
- `ja-2a-014` (2a hard, 17/21): Five failures wrote ブレックファースト, the standard katakana; accept list too strict.
- `ja-2a-017` (2a easy, 2/21): Promotion for job promotion is odd in Japanese (プロモーション means marketing); flagged naturalness.
- `ja-2b-043` (2b hard, 5/21): Strong models write SAP at audio start; likely clipped onset, an audio artifact not difficulty.
- `ja-3-044` (3 hard, 8/21): Accept list lacks 'ikou' (valid romanization one model wrote); fail count sits at band edge.
- `ja-3-010` (3 hard, 15/21): Many models hear 'ume' (梅) for ame; TTS likely mispronounced 雨.
