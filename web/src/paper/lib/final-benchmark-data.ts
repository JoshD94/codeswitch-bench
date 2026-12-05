import { z } from "zod";
import suppliedExport from "@/paper/data/final-benchmark.json";

const rate = z.number().finite().min(0).max(1);
const count = z.number().int().nonnegative();
const tau = z.number().min(-1).max(1);

export const finalBenchmarkSchema = z
  .object({
    source: z.string().min(1),
    mini50: z.object({
      sentences: count.positive(),
      per_cell: count.positive(),
      languages: count.positive(),
      patterns: count.positive(),
      candidate_pool: count.positive(),
      removed_low_pass: count,
      low_pass_threshold_models: count.positive(),
      splits: count.positive(),
      split_models: count.positive(),
      methods: z
        .array(
          z.object({
            method: z.string().min(1),
            heldout_tau: tau,
            heldout_mae_pp: z.number().nonnegative(),
            selected: z.boolean(),
          }),
        )
        .min(1),
      hand_swaps: count,
      in_sample: z.object({ models: count.positive(), tau, mae_pp: z.number().nonnegative() }),
      failure_modes: z.object({
        phonetic: count,
        translated: count,
        dropped: count,
        other: count,
        wrong_word: count,
        partial: count,
      }),
      models: z
        .array(
          z.object({
            id: z.string().min(1),
            name: z.string().min(1),
            open: z.boolean(),
            full: rate,
            mini50: rate,
          }),
        )
        .min(1),
    }),
    grader: z.object({
      graded_rows: count.positive(),
      layers: z.object({ strict: rate, lenient: rate, adjudicated: rate }),
      lenient_failures: count.positive(),
      adjudicator_flips: count,
      llm_agreement: z.object({ sample_n: count.positive(), agreement: rate, kappa: tau }),
      task_validation: z.object({
        rows: count.positive(),
        errors: count,
        flagged_for_review: count,
      }),
      spanish_review: z.object({ proposed: count, applied: count, reverted: count }),
      human_agreement_n: count.nullable(),
    }),
  })
  .superRefine((data, ctx) => {
    const issue = (message: string) => ctx.addIssue({ code: "custom", message });
    const { mini50, grader } = data;
    if (mini50.sentences !== mini50.per_cell * mini50.languages * mini50.patterns) {
      issue("Mini-50 must contain the stated number of sentences per language and pattern.");
    }
    if (mini50.models.length !== mini50.in_sample.models) {
      issue("Mini-50 model rows must match the in-sample model count.");
    }
    const failures = Object.values(mini50.failure_modes).reduce((sum, n) => sum + n, 0);
    const expected = mini50.models.reduce(
      (sum, model) => sum + Math.round((1 - model.mini50) * mini50.sentences),
      0,
    );
    if (failures !== expected) {
      issue("Mini-50 failure labels must account for every failed sentence.");
    }
    const { strict, lenient, adjudicated } = grader.layers;
    if (!(strict <= lenient && lenient <= adjudicated)) {
      issue("Grader layers must respect strict ≤ lenient ≤ adjudicated.");
    }
    if (Math.abs(grader.lenient_failures / grader.graded_rows - (1 - lenient)) > 0.0006) {
      issue("Lenient failures must match the lenient pass rate over all graded rows.");
    }
    if (grader.adjudicator_flips > grader.lenient_failures) {
      issue("The adjudicator cannot flip more transcripts than failed lenient matching.");
    }
    const review = grader.spanish_review;
    if (review.applied + review.reverted !== review.proposed) {
      issue("Spanish review outcomes must sum to the proposed changes.");
    }
  });

export type FinalBenchmarkData = z.infer<typeof finalBenchmarkSchema>;

// Invalid supplied data is unavailable, never replaced with synthetic figures.
const parsed = finalBenchmarkSchema.safeParse(suppliedExport);
export const finalBenchmarkData = parsed.success ? parsed.data : null;
export const finalBenchmarkDataError = parsed.success ? null : parsed.error.message;
