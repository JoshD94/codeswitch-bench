export const pipeline = {
  title: "Two AI-assisted stages",
  intro:
    "The evaluation uses three test sets drawn from the same scripts: the full benchmark on synthetic speech, a human set with human recordings, and Mini-50, the submitted test set.",
  testSets: [
    {
      name: "Full benchmark",
      size: "1,250 sentences (5 languages × 5 patterns × 50)",
      audio: "ElevenLabs voice and OpenAI voice",
      purpose: "Screening and the main findings",
    },
    {
      name: "Human set",
      size: "101 sentences (2 hard and 2 easy per language × pattern, plus 1 from an early round)",
      audio: "Human recordings and both synthetic voices",
      purpose: "Whether results hold on human speech",
    },
    {
      name: "Mini-50",
      size: "50 sentences (2 per language × pattern)",
      audio: "ElevenLabs voice",
      purpose: "Submitted test set that reproduces the full ranking",
    },
  ],
  figureCaption:
    "Stage 1 screens model performance on synthetic speech. Stage 2 evaluates the same models on human recordings of the human set and selects Mini-50, the submitted test set.",
  screeningFinding:
    "Screening identified patterns for which model performance differed. Translations and phonetic substitutions both fail target recovery but receive distinct failure labels.",
  finalStage: {
    title: "Human set and Mini-50",
    description:
      "The human set and Mini-50 are separate subsets of the full benchmark. Their results are being added to this page.",
    steps: [
      { label: "Five patterns × five languages defined", done: true },
      { label: "Round 1 screening complete", done: true },
      {
        label: "Select the human set: 2 hard and 2 easy sentences per pattern per language",
        done: true,
      },
      { label: "Record human audio for the 101 sentences of the human set", done: true },
      {
        label: "Run all models on human audio and both synthetic voices for the human set",
        done: true,
      },
      {
        label:
          "Select Mini-50: 2 sentences per pattern per language that preserve the full ranking",
        done: true,
      },
      { label: "Publish human-set and Mini-50 results on this page", done: false },
    ],
  },
  speakers: [
    { language: "Indonesian", speaker: "Josh" },
    { language: "Korean", speaker: "Junghoon" },
    { language: "Mandarin", speaker: "Josh" },
    { language: "Japanese", speaker: "Josh" },
    { language: "Spanish", speaker: "Chimdi" },
  ],
  pairing:
    "Each sentence in the human set has a human recording and a recording in each synthetic voice. A failure confined to a synthetic recording may reflect an effect of that voice. Pairing recordings of the same script permits comparison while holding the script constant.",
} as const;

export const grader = {
  title: "How we grade",
  intro:
    "Deterministic matching checks for accepted spellings. An LLM adjudicator then reviews the remaining failures, limited to formatting differences. A separate semantic judge assesses whether meaning is preserved.",
  adjudicated: {
    title: "Round 1 primary metric: adjudicated pass rate",
    description:
      "A clip passes when the transcript recovers every switched word or phrase. An LLM reviews transcripts that fail lenient matching and may accept only differences in spacing, script variants, or affix attachment. Translations remain failures.",
    distinction: "Formatting adjudication is distinct from semantic grading.",
  },
  strict: {
    title: "Strict recovery",
    description:
      "A clip passes only if every switched word or phrase appears in an accepted spelling. Before matching, the scorer applies Unicode NFKC normalization, folds case, removes punctuation, and converts traditional Chinese to simplified Chinese.",
  },
  lenient: {
    title: "Lenient recovery",
    description:
      "Lenient matching also accepts approved romanizations (e.g., xizao for 洗澡) and katakana or hangul forms. It distinguishes approved changes in script from other failures to match the target.",
  },
  adjudicator: {
    title: "Adjudicated recovery",
    method: "LLM · Claude Haiku 5.5",
    description:
      "Claude Haiku 5.5 reviews transcripts that fail lenient matching, following a written rubric. It may accept formatting differences only and must quote the exact substring it accepts. A pass that relies on a spelling variant requires confirmation by Claude Opus 5.5.",
  },
  semantic: {
    title: "Semantic recovery",
    method: "LLM · semantic judge",
    description:
      "Semantic grading assesses whether the transcript preserves the target’s meaning, including through translation. For example, translating mes as “month” would pass semantic grading but fails strict, lenient, and adjudicated recovery. Semantic grades are not part of the reported results.",
  },
  validation: {
    title: "Grader validation",
    intro:
      "Code determines nearly every verdict; the adjudicator only rescues formatting differences. We checked the adjudicator against an independent model and validated the answer keys.",
  },
  examples: [
    { output: "mes", strict: true, lenient: true, adjudicated: true, semantic: true },
    { output: "month", strict: false, lenient: false, adjudicated: false, semantic: true },
    { output: "mess", strict: false, lenient: false, adjudicated: false, semantic: false },
    { output: null, strict: false, lenient: false, adjudicated: false, semantic: false },
  ],
  secondary:
    "Full-clip WER and MER provide a comparison between aggregate transcription error and target recovery. Pass rates are reported with 95% bootstrap confidence intervals.",
} as const;
