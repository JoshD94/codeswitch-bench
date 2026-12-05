// Team-supplied findings from results/findings.md in JoshD94/codeswitch-bench
// (codeswitch-results.md, December 5, 2026). Unless noted: 20 full-coverage models,
// ElevenLabs voice, no language hint, adjudicated grading, 95% CIs bootstrapped over sentences.

export type FindingExample = {
  lang: string;
  sentenceLang?: string;
  before?: string;
  target: string;
  after?: string;
  outputBefore?: string;
  output: string;
  outputAfter?: string;
  model?: string;
};

export type Finding = {
  id: string;
  key: string;
  title: string;
  body: string;
  example?: FindingExample;
};

export const findingsScope =
  "Unless noted otherwise, the findings below use the 20 full-coverage models, the ElevenLabs voice without a language hint, and adjudicated grading. Intervals are 95% confidence intervals bootstrapped over sentences; differences are in percentage points.";

export const findings = {
  direction: {
    id: "F1",
    key: "direction",
    title: "A foreign word inside an English sentence is the hardest switch",
    body: "Pattern 1a passed 41% of the time, compared with 76% for pattern 2a, an English word inside a foreign sentence: a difference of −35 points (CI −39 to −30). The gap appears in all five languages. It is largest in Japanese (47 points) and smallest in Spanish (13 points).",
    example: {
      lang: "ko",
      target: "회의",
      after: " starts at three…",
      output: "Praise",
      outputAfter: " starts at three…",
      model: "OpenAI gpt-4o-transcribe",
    },
  },
  phonetic: {
    id: "F2",
    key: "phonetic",
    title: "Models transcribe the sound of the switched word and rarely translate it",
    body: "Of 7,998 failed keys, 78% (CI 76–79) were phonetic substitutions, in which the model wrote the foreign word as English-sounding text. Omissions accounted for 7% and translations for 6%. In Korean clause switches, omissions rose to 39% of failures.",
    example: {
      lang: "ja",
      before: "The ",
      target: "予算",
      after: " for Q3…",
      outputBefore: "The ",
      output: "yozan",
      outputAfter: " for Q3…",
    },
  },
  human: {
    id: "F3",
    key: "human",
    title: "Human speech scores between the two synthetic voices",
    body: "Across 21 models on 101 sentences, the pass rate was 58% on human recordings, 68% on the ElevenLabs voice and 44% on the OpenAI voice. The ElevenLabs voice scored 10 points above human speech (CI 5–16), and the OpenAI voice 13 points below it (CI 7–19). The order of models on human speech tracks their order on synthetic speech (Kendall τ = 0.83).",
  },
  voice: {
    id: "F4",
    key: "voice",
    title: "The OpenAI voice is harder for every model, and the ranking barely changes",
    body: "On the same sentences, the OpenAI voice lowered pass rates by 19 points on average (CI 18–21). All 20 models declined, by 3 to 25 points, and the ranking was largely preserved (τ = 0.86). There is no evidence of a home-voice advantage: the decline for ElevenLabs Scribe v3 differed from that of the other models by +1.3 points (CI −0.7 to +3.3), and OpenAI’s own models declined 4.2 points more on the OpenAI voice.",
  },
  script: {
    id: "F5",
    key: "script",
    title: "In Japanese and Korean, most misses on English words are katakana or hangul spellings",
    body: "For English words in Japanese sentences, the strict pass rate was 11%; counting katakana forms such as アンブレラ raised it to 79%. In Korean, counting hangul forms raised it from 10% to 75%. Other languages changed by less than 2 points. Without the per-language lists of accepted spellings, Japanese and Korean results would understate recovery.",
  },
  untranslatable: {
    id: "F6",
    key: "untranslatable",
    title: "Untranslatable words are recovered more often than ordinary foreign words",
    body: "Pattern 1b (dishes, places and cultural terms) passed 56% of the time, compared with 41% for pattern 1a: +15 points (CI +10 to +20). The advantage appears in all five languages and is largest in Korean (+26 points).",
    example: { lang: "zh", target: "三里屯", output: "Sannytown" },
  },
  loanword: {
    id: "F7",
    key: "loanword",
    title: "Borrowed business English is recovered more often than random English words",
    body: "Pattern 2b passed 85% of the time, compared with 76% for pattern 2a: +9 points (CI +6 to +13). The difference is driven by Korean (+23 points) and Japanese (+19 points). Indonesian affixed forms (di-brief, meeting-nya) passed 72%, compared with 84% for bare forms, a difference within noise.",
    example: {
      lang: "id",
      sentenceLang: "id",
      before: "Gue ",
      target: "di-brief",
      after: " dulu…",
      output: "Gedi brief",
      outputAfter: " dulu…",
      model: "Qwen3-ASR 1.7B",
    },
  },
  hint: {
    id: "F8",
    key: "hint",
    title: "A language hint mainly helps clause switches",
    body: "Across 15 models, a language hint raised the pass rate by 1.5 points (CI +1.1 to +1.8). Clause switches improved by 6.0 points (CI +5.0 to +6.9); single-word patterns changed by less than 1 point. By model, the change was +6.5 points for Google Chirp 3, +5.5 for Soniox, +5.4 for AssemblyAI Universal 3.7, +2.2 for OpenAI gpt-transcribe, −0.7 for ElevenLabs Scribe v3 and −1.6 for Deepgram Nova-3. APIs accept different types of hint, so effects should be compared within each model.",
  },
  open: {
    id: "F9",
    key: "open",
    title: "The best open-weight model trails the best API by 7 points",
    body: "Whisper large-v3 passed 78.4% of the time, compared with 85.7% for ElevenLabs Scribe v3: a gap of 7.3 points (CI 5.3–9.4). In Mandarin the gap closes, and Paraformer-zh is within the confidence interval of the best API.",
  },
  wispr: {
    id: "F10",
    key: "wispr",
    title: "Wispr Flow ranks mid-table on synthetic voices and near the top on human speech",
    body: "Wispr Flow, a consumer dictation application, was evaluated on subsets. On 710 shared synthetic clips it passed 60%, and four APIs exceeded it with confidence intervals clear of zero. On the 101 human clips it passed 72%, ranking fifth of 13 systems with human runs; no API exceeded it with an interval clear of zero (highest: OpenAI gpt-4o-transcribe, 77%).",
  },
  position: {
    id: "F11",
    key: "position",
    title: "The position of the switched word does not measurably affect recovery",
    body: "In an exploratory comparison, pass rates were 66% for switched words at the start of the sentence, 69% in the middle and 67% at the end; the start − end difference was −0.9 points (CI −6.3 to +4.4). The order of clauses in clause switches also had no effect beyond noise.",
  },
} as const satisfies Record<string, Finding>;
