import { z } from "zod";
import suppliedExport from "@/paper/data/human-speech.json";

const rate = z.number().finite().min(0).max(1);
const difference = z.number().min(-1).max(1);
const count = z.number().int().nonnegative();
const voiceRow = z.object({
  label: z.string().min(1),
  human: rate,
  elevenlabs: rate,
  openai: rate,
});
const estimate = z
  .tuple([difference, difference, difference])
  .refine(([value, low, high]) => low <= value && value <= high, {
    message: "A difference must lie inside its confidence interval.",
  });

export const humanSpeechSchema = z.object({
  source: z.string().min(1),
  human_set_sentences: count.positive(),
  paired: z.object({ models: count.positive(), sentences: count.positive() }),
  kendall_tau: z.object({
    human_vs_elevenlabs: z.number().min(-1).max(1),
    elevenlabs_vs_openai: z.number().min(-1).max(1),
  }),
  by_difficulty: z
    .array(voiceRow.extend({ human_minus_elevenlabs: estimate, human_minus_openai: estimate }))
    .length(3),
  by_pattern: z.array(voiceRow).length(5),
  by_language: z.array(voiceRow.extend({ speaker: z.string().min(1) })).length(5),
  examples: z.object({
    models: count.positive(),
    rows: z
      .array(
        z.object({
          before: z.string(),
          target: z.string().min(1),
          lang: z.string().min(2),
          after: z.string(),
          sentence_lang: z.string().min(2).optional(),
          human: count,
          elevenlabs: count,
        }),
      )
      .min(1),
  }),
  wispr_flow: z.object({ human: rate, clips: count.positive() }),
  models: z
    .array(
      z
        .object({
          model: z.string().min(1),
          open_weights: z.boolean(),
          elevenlabs_rank: count.positive(),
          human: rate,
          human_ci95: z.tuple([rate, rate]),
        })
        .refine((row) => row.human_ci95[0] <= row.human && row.human <= row.human_ci95[1], {
          message: "The human pass rate must lie inside its confidence interval.",
        }),
    )
    .min(1),
});

export type HumanSpeechData = z.infer<typeof humanSpeechSchema>;

const parsed = humanSpeechSchema.safeParse(suppliedExport);
export const humanSpeechData: HumanSpeechData | null = parsed.success ? parsed.data : null;
