// Static copy from the team spec; numerical records live in the validated figure exports.

export const testSets = [
  {
    name: "Full benchmark",
    size: "1,250 sentences (5 languages × 5 patterns × 50)",
    audio: "ElevenLabs and OpenAI voices",
    purpose: "Screening and the main findings",
  },
  {
    name: "Human set",
    size: "101 sentences",
    audio: "Human recordings and both synthetic voices",
    purpose: "Comparison of synthetic and human speech",
  },
  {
    name: "Mini-50 (submitted)",
    size: "50 sentences (2 per language and pattern)",
    audio: "ElevenLabs voice",
    purpose: "A small set that reproduces the full ranking",
  },
] as const;

export const miniFiftyPrompt =
  "Transcribe the attached audio clip exactly as spoken… do not translate any word.";

export const benchmarkLimitations = [
  {
    title: "Synthetic audio.",
    body: "Most graded audio is synthetic. Human audio consists of one speaker per language reading 101 sentences, so language, speaker, accent and recording conditions cannot be separated. Languages should not be ranked from the human results.",
  },
  {
    title: "Read speech.",
    body: "Human recordings consist of read speech rather than spontaneous conversation.",
  },
  {
    title: "Exposure to the synthetic voice.",
    body: "The recording tool allowed speakers to play the synthetic clip before recording, so some human recordings may reproduce its pronunciation.",
  },
  {
    title: "Selection of the human set.",
    body: "The hard half of the human set was selected from failures on the ElevenLabs voice, which biases that comparison by construction. Human results should be compared with the OpenAI voice, which played no part in selection.",
  },
  {
    title: "Sentences failed by every model.",
    body: "Forty-nine sentences fail on every model; most reflect TTS or answer-key artifacts. They remain in the full benchmark score and are excluded from the human set and Mini-50.",
  },
  {
    title: "Language hints.",
    body: "APIs accept different types of language hint, so hint effects are reported per model.",
  },
  {
    title: "Partial coverage.",
    body: "Soniox and Wispr Flow were evaluated on subsets of the clips and should be compared with other models only on shared clips. The Groq Whisper endpoint was dropped because of rate limits.",
  },
  {
    title: "Spanish.",
    body: "Spanish is the easiest language in the benchmark and separates models least.",
  },
  {
    title: "No monolingual baseline.",
    body: "Failure to recover a switched word does not establish that the language switch caused the error. The model may also fail to recover the word in a monolingual sentence in the target language.",
  },
  {
    title: "Adjudicator validation.",
    body: "The adjudicator accepts formatting differences but not translations. Its agreement with human annotations has not been measured; reported agreement is between two LLMs.",
  },
  {
    title: "Script review.",
    body: "An LLM generated the scripts. Automated validation flagged 46 sentences for native-speaker review.",
  },
  {
    title: "Availability of human audio.",
    body: "The human recordings are not yet in the public repository, so the human-speech results cannot be reproduced independently.",
  },
] as const;

export const reproductionCommands = `git clone https://github.com/JoshD94/codeswitch-bench
cd codeswitch-bench
uv sync
python eval/run_api.py    # transcribe all clips with each model
python eval/grade.py      # → results/graded.jsonl, results/summary.json`;

export const benchmarkDataLayout = [
  { path: "tasks/", contents: "Test cases: script, switched target(s), accepted spellings" },
  {
    path: "audio/<tts|human>/<lang>/<id>",
    contents: "Audio clips (human clips as 16 kHz mono WAV)",
  },
  { path: "results/raw/<model>.jsonl", contents: "Raw transcripts" },
  { path: "results/graded.jsonl", contents: "Per-clip grades" },
  {
    path: "results/summary.json",
    contents: "Pass rates with 95% CIs by model, language, pattern, source, hint",
  },
] as const;
