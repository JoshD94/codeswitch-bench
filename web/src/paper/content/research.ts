// Team-supplied publication copy. Measurements live in the separately validated export.
export const site = {
  repo: "https://github.com/JoshD94/codeswitch-bench",
};

export const copy = {
  problem: [
    "Code-switching is the use of more than one language within an utterance. Examples include naming a dish in another language after ‘I’m craving,’ inserting ‘TLDR’ into a Spanish sentence, and starting an utterance in English and completing it in Mandarin. The switched expression can identify a dish, place, or action central to the utterance’s meaning.",
    "Word error rate (WER) weights word errors equally. In an 11-word sentence with one Spanish word, an error on that word yields 9.09% WER if the rest of the transcript is correct. Although approximately 91% of the words are correct, the error can alter the meaning of the utterance.",
    "WER assigns the same penalty to the phonetic substitution ‘mess’ and the English translation ‘month’ for the Spanish target mes: each is one substitution. The first alters the meaning; the second preserves it. Neither preserves the switched word, so both fail the primary target recovery criterion.",
  ],
  design: [
    "The benchmark uses grammatical sentences with low contextual predictability to reduce the role of language-model completion.",
    "In a sentence frame such as ‘See you at the end of the ___,’ a model can infer ‘month’ from the surrounding words without identifying it in the audio. The test design uses less predictable targets to reduce this possibility.",
    "The evaluation aims to distinguish recognition of the spoken target from completion of a familiar sentence.",
  ],
};

export const patterns = [
  {
    id: "1a",
    name: "English + random foreign word",
    description:
      "One common word from another language occurs at a randomly selected position in an English sentence.",
  },
  {
    id: "1b",
    name: "English + untranslatable word",
    description:
      "A non-English term with no direct English equivalent occurs in an English sentence. Examples include names of foods, cities, and towns.",
  },
  {
    id: "2a",
    name: "Foreign + random English word",
    description: "One common English word occurs within a sentence in another language.",
  },
  {
    id: "2b",
    name: "Foreign + English loanword",
    description:
      "An English slang or technical term used as a loanword occurs in a sentence in another language.",
  },
  {
    id: "3",
    name: "Phrase-level switch",
    description: "An utterance begins in one language and concludes with a phrase in another.",
  },
] as const;
