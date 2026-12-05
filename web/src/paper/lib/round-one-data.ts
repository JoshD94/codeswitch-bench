import { z } from "zod";
import suppliedLeaderboard from "@/paper/data/leaderboard-combined.json";
import suppliedFigures from "@/paper/data/final-figure-data.json";
import suppliedScreening from "@/paper/data/round-one-screening.json";

const rate = z.number().finite().min(0).max(1);
const difference = z.number().finite().min(-1).max(1);
const count = z.number().int().positive();
const interval = z.tuple([rate, rate]).refine(([low, high]) => low <= high);
const language = z.enum(["es", "id", "ja", "ko", "zh"]);
const pattern = z.enum(["1a", "1b", "2a", "2b", "3"]);
const percentage = z
  .number()
  .min(0)
  .max(100)
  .transform((value) => value / 100);
const strictScore = z
  .string()
  .regex(/^\d{1,3}\.\d \(\d{1,3}\.\d–\d{1,3}\.\d\)(?: \(n=\d+\))?$/)
  .transform((value) => {
    const [estimate, low, high] = value.match(/\d+(?:\.\d+)?/g)!.map(Number);
    return { rate: estimate! / 100, ci95: [low! / 100, high! / 100] };
  })
  .pipe(
    z
      .object({ rate, ci95: interval })
      .refine(({ rate, ci95 }) => ci95[0] <= rate && rate <= ci95[1]),
  );
const modelResult = z
  .object({
    rank: count,
    id: z.string().min(1),
    name: z.string().min(1),
    open: z.boolean(),
    el_strict: strictScore,
    el_adj: percentage,
    oa_strict: strictScore,
    oa_adj: percentage,
    price: z.union([z.literal("—").transform(() => null), z.string().regex(/^\d+\.\d{2}$/)]),
    human: percentage.nullable(),
    human_ci: z.tuple([percentage, percentage]).nullable(),
    mini: percentage.nullable(),
  })
  .refine((row) => row.el_strict.rate <= row.el_adj && row.oa_strict.rate <= row.oa_adj)
  .refine(
    (row) =>
      !row.human_ci ||
      (row.human !== null && row.human_ci[0] <= row.human && row.human <= row.human_ci[1]),
  );

const effect = z
  .object({ difference, ci95: z.tuple([difference, difference]) })
  .refine(({ difference, ci95 }) => ci95[0] <= difference && difference <= ci95[1]);

export const roundOneSchema = z
  .object({
    leaderboard: z.array(modelResult).min(1),
    figures: z.object({
      overview: z.object({
        systems: count,
        full_coverage_systems: count,
        scripts: count,
        human_scripts: count,
        graded_rows: count,
        adjudicated: rate,
        adjudicated_ci95: interval,
      }),
      partial_coverage: z.record(
        z.string(),
        z.object({
          elevenlabs_clips: count.optional(),
          openai_clips: count,
          human_clips: count.optional(),
          human_rate: rate.optional(),
        }),
      ),
      patterns: z.array(z.object({ pattern, rate })),
      language_gaps: z.tuple([
        z.object({ language: z.string(), gap: rate }),
        z.object({ language: z.string(), gap: rate }),
      ]),
      hints: z.object({
        models: count,
        overall: effect,
        clause_switch: effect,
        per_model: z.array(z.object({ model: z.string(), difference })),
      }),
      voice_drop: z.object({ difference, ci95: interval, kendall_tau: difference }),
      failures: z.object({
        total: count,
        phonetic: rate,
        phonetic_ci95: interval,
        dropped: rate,
        translated: rate,
      }),
      agreement: z.object({
        sample: count,
        verdict_agreement: rate,
        kappa: difference,
        human_sample: count.nullable(),
      }),
      examples: z.array(
        z.object({
          reference: z.string().min(1),
          language: z.string(),
          output: z.string().min(1),
          model: z.string().optional(),
        }),
      ),
    }),
  })
  .superRefine(({ leaderboard, figures }, ctx) => {
    const issue = (message: string) => ctx.addIssue({ code: "custom", message });
    const ids = new Set(leaderboard.map((row) => row.id));
    const partial = Object.entries(figures.partial_coverage);
    const { overview } = figures;
    if (
      ids.size !== leaderboard.length ||
      ids.size !== overview.systems ||
      ids.size - partial.length !== overview.full_coverage_systems ||
      partial.some(([id]) => !ids.has(id))
    ) {
      issue("System IDs and full and partial coverage must match the reported totals.");
    }
    if (
      leaderboard.some((row, index) => {
        const previous = leaderboard[index - 1];
        return row.rank !== index + 1 || (previous && previous.el_adj < row.el_adj);
      })
    ) {
      issue("Leaderboard ranks must be sequential in descending ElevenLabs score order.");
    }
    if (
      partial.some(
        ([, row]) =>
          (row.elevenlabs_clips ?? 0) >= overview.scripts || row.openai_clips >= overview.scripts,
      )
    ) {
      issue("Reported partial synthetic coverage must be lower than the script count.");
    }
  });

export type RoundOneData = z.infer<typeof roundOneSchema>;

const errorRate = z.number().finite().nonnegative();

export const screeningSchema = z
  .object({
    scripts: count,
    models: z.array(z.object({ model: z.string(), adjudicated: rate, mean_mer: errorRate })).min(1),
    pattern3: z.object({ rate, ci95: interval }),
    by_language: z.object({
      avg_adjudicated: z.record(language, rate),
      pooled_ci95: z.record(language, interval),
    }),
    only_key_wrong: z.object({
      n_models: count,
      latin_failures: count,
      latin_failures_only_key_wrong: count,
      share: rate,
      by_category: z.record(pattern, z.tuple([count, count, rate])),
    }),
    case_mes: z
      .array(
        z.object({
          model: z.string(),
          text: z.string().min(1),
          pass_strict: z.boolean(),
          pass_adjudicated: z.boolean(),
          fail_label: z.string().nullable(),
          mer: errorRate,
        }),
      )
      .min(1),
  })
  .refine(({ only_key_wrong: misses, models }) => {
    const totals = Object.values(misses.by_category);
    return (
      misses.n_models === models.length &&
      totals.reduce((sum, [only]) => sum + only, 0) === misses.latin_failures_only_key_wrong &&
      totals.reduce((sum, [, failed]) => sum + failed, 0) === misses.latin_failures &&
      Math.abs(misses.latin_failures_only_key_wrong / misses.latin_failures - misses.share) < 0.0001
    );
  });

export type ScreeningData = z.infer<typeof screeningSchema>;

const parsedScreening = screeningSchema.safeParse(suppliedScreening);
export const screeningData = parsedScreening.success ? parsedScreening.data : null;

const parsed = roundOneSchema.safeParse({
  leaderboard: suppliedLeaderboard,
  figures: suppliedFigures,
});
export const roundOneData = parsed.success ? parsed.data : null;

export function fullCoverageResults(data: RoundOneData) {
  return data.leaderboard.filter(
    (row) => !Object.prototype.hasOwnProperty.call(data.figures.partial_coverage, row.id),
  );
}

export function percent(value: number, decimals = 1) {
  return `${(value * 100).toFixed(decimals)}%`;
}

export function percentagePoints(value: number) {
  return `${value > 0 ? "+" : ""}${(value * 100).toFixed(1)} pp`;
}
