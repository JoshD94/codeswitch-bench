import { modelName } from "@/paper/lib/model-names";
import { percent } from "@/paper/lib/round-one-data";
import type { FinalBenchmarkData } from "@/paper/lib/final-benchmark-data";
import { MeasuredFigure, RateAxis } from "./round-one-figures";

const signedPoints = (value: number) =>
  `${value > 0 ? "+" : value < 0 ? "−" : "±"}${Math.abs(value)}`;

export function MiniFiftyFigure({ data }: { data: FinalBenchmarkData["mini50"] }) {
  const rows = [...data.models].sort((a, b) => b.full - a.full || b.mini50 - a.mini50);
  const label = (row: (typeof rows)[number]) => `${modelName(row.id)}${row.open ? " · open" : ""}`;
  const points = (row: (typeof rows)[number]) => Math.round((row.mini50 - row.full) * 1000) / 10;
  return (
    <MeasuredFigure
      id="FIG-14"
      title="Mini-50 compared with the full benchmark"
      caption={
        <>
          Adjudicated pass rate of each model on the full benchmark (
          {data.candidate_pool.toLocaleString("en-US")} sentences) and on Mini-50 ({data.sentences}{" "}
          sentences), ElevenLabs voice, no language hint. Models are ordered by full-benchmark
          score. Across all {data.in_sample.models} models the Mini-50 ranking agrees with the full
          ranking (Kendall τ = {data.in_sample.tau.toFixed(3)}, mean absolute error{" "}
          {data.in_sample.mae_pp.toFixed(1)} percentage points). These values are in-sample; the
          held-out estimates are given in the text. Soniox and Wispr Flow were not run on Mini-50.
        </>
      }
    >
      <p className="results-chart-legend">
        <span>
          <i className="results-dot-before" />
          Full benchmark
        </span>
        <span>
          <i className="results-dot-after" />
          Mini-50
        </span>
      </p>
      <div
        className="results-row-chart results-paired-rows"
        role="group"
        aria-label="Full benchmark compared with Mini-50"
      >
        <div className="results-chart-columns" aria-hidden="true">
          <span>Model</span>
          <RateAxis />
          <span>Full → Mini-50</span>
          <span>Δ pp</span>
        </div>
        {rows.map((row) => (
          <div className="results-chart-row" key={row.id}>
            <span className="results-row-label">{label(row)}</span>
            <div className="results-pair-plot" aria-hidden="true">
              <span
                className="results-pair-line"
                style={{
                  left: percent(Math.min(row.full, row.mini50)),
                  width: percent(Math.abs(row.mini50 - row.full)),
                }}
              />
              <i className="results-dot-before" style={{ left: percent(row.full) }} />
              <i className="results-dot-after" style={{ left: percent(row.mini50) }} />
            </div>
            <span className="results-row-value">
              <span className="sr-only">Full benchmark: </span>
              {percent(row.full)} <span aria-hidden="true">→</span>{" "}
              <span className="sr-only">Mini-50: </span>
              {percent(row.mini50, 0)}
            </span>
            <span className="results-row-count">
              <span className="sr-only">Difference in percentage points: </span>
              {signedPoints(points(row))}
            </span>
          </div>
        ))}
        <p className="results-axis-title">Adjudicated pass rate</p>
      </div>
    </MeasuredFigure>
  );
}

export function GraderLayersFigure({ data }: { data: FinalBenchmarkData["grader"] }) {
  const layers = [
    {
      name: "Strict",
      method: "Code",
      rule: "Accepted native spellings, after normalization",
      rate: data.layers.strict,
    },
    {
      name: "Lenient",
      method: "Code",
      rule: "Also accepts katakana and hangul loanword forms and approved romanizations",
      rate: data.layers.lenient,
    },
    {
      name: "Adjudicated",
      method: "Claude Haiku 5.5 with a rubric",
      rule: "Accepts formatting differences only and must quote the exact substring; passes that rely on a spelling variant require confirmation by Claude Opus 5.5",
      rate: data.layers.adjudicated,
    },
  ];
  return (
    <MeasuredFigure
      id="FIG-12"
      title="Grading layers"
      caption={
        <>
          Pass rate after each grading layer, over all {data.graded_rows.toLocaleString("en-US")}{" "}
          graded transcripts (all systems, both synthetic voices, human audio, with and without a
          language hint). The adjudicator changed {data.adjudicator_flips.toLocaleString("en-US")}{" "}
          of {data.lenient_failures.toLocaleString("en-US")} lenient failures to passes; code alone
          determines every other verdict.
        </>
      }
    >
      <div className="results-table-scroll" tabIndex={0} role="region" aria-label="Grading layers">
        <table role="table" className="results-data-table grader-layers-table">
          <thead role="rowgroup">
            <tr role="row">
              <th role="columnheader" scope="col">
                Layer
              </th>
              <th role="columnheader" scope="col">
                Rule
              </th>
              <th role="columnheader" scope="col">
                Pass rate
              </th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            {layers.map((layer) => (
              <tr role="row" key={layer.name}>
                <th role="rowheader" scope="row">
                  {layer.name}
                  <small>{layer.method}</small>
                </th>
                <td role="cell" data-label="Rule">
                  {layer.rule}
                </td>
                <td role="cell" data-label="Pass rate">
                  {percent(layer.rate)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </MeasuredFigure>
  );
}
