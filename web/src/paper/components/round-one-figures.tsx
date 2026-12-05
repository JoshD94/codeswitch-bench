import type { ReactNode } from "react";
import {
  fullCoverageResults,
  percent,
  percentagePoints,
  type RoundOneData,
  type ScreeningData,
} from "@/paper/lib/round-one-data";
import { modelName } from "@/paper/lib/model-names";

type FigureProps = {
  id: string;
  title: string;
  caption: ReactNode;
  children: ReactNode;
  featured?: boolean;
};

export function MeasuredFigure({ id, title, caption, children, featured = false }: FigureProps) {
  return (
    <figure
      className={`results-measured-figure${featured ? " figure-featured" : ""}`}
      data-figure-id={id}
      aria-labelledby={`${id}-title`}
    >
      <header>
        <span className="results-figure-id">Figure {id.replace("FIG-", "")}.</span>
        <h3 id={`${id}-title`}>{title}</h3>
      </header>
      {children}
      <figcaption>{caption}</figcaption>
    </figure>
  );
}

function RateMark({ value, open = false }: { value: number; open?: boolean }) {
  return (
    <svg
      className="results-fill-bar"
      viewBox="0 0 100 8"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <rect width={100} height={8} className="results-bar-track" />
      <rect width={value * 100} height={8} className={open ? "results-bar-open" : "results-bar"} />
    </svg>
  );
}

function Score({ value, decimals = 1 }: { value: number | null; decimals?: number }) {
  return value === null ? <span aria-label="Not supplied">—</span> : percent(value, decimals);
}

function HumanInterval({ interval }: { interval: readonly [number, number] }) {
  return (
    <small className="results-leaderboard-ci">
      <span className="sr-only">95% CI: </span>
      {interval.map((value) => Math.round(value * 100)).join("–")}%
    </small>
  );
}

export function LeaderboardFigure({ data }: { data: RoundOneData }) {
  const partial = data.figures.partial_coverage;
  return (
    <MeasuredFigure
      id="FIG-03"
      title="Model leaderboard"
      featured
      caption={
        <>
          Global ranks use adjudicated pass rates on the ElevenLabs voice without a language hint.
          The four highest-scoring models have overlapping confidence intervals. † Partial coverage:
          Soniox used {partial["soniox-stt-async"]?.openai_clips.toLocaleString("en-US")} OpenAI
          clips; Wispr Flow used {partial["wispr-flow"]?.elevenlabs_clips?.toLocaleString("en-US")}{" "}
          ElevenLabs, {partial["wispr-flow"]?.openai_clips} OpenAI and{" "}
          {partial["wispr-flow"]?.human_clips} human clips. Compare partial runs only on shared
          clips. Prices are list estimates per hour of audio.
        </>
      }
    >
      <table role="table" className="results-data-table results-leaderboard">
        <colgroup>
          <col className="results-leaderboard-model" />
          <col className="results-leaderboard-primary" />
          <col span={4} />
        </colgroup>
        <thead role="rowgroup">
          <tr role="row">
            <th role="columnheader" scope="col">
              Model (rank)
            </th>
            <th role="columnheader" scope="col">
              ElevenLabs voice
            </th>
            <th role="columnheader" scope="col">
              OpenAI voice
            </th>
            <th role="columnheader" scope="col">
              Human
            </th>
            <th role="columnheader" scope="col">
              Mini-50
            </th>
            <th role="columnheader" scope="col">
              $/audio hr
            </th>
          </tr>
        </thead>
        {([false, true] as const).map((open) => (
          <tbody
            role="rowgroup"
            key={String(open)}
            aria-label={open ? "Open models" : "Closed models"}
          >
            <tr role="row" className="results-leaderboard-group">
              <th role="rowheader" colSpan={6} scope="rowgroup">
                {open ? "Open models" : "Closed models"}
              </th>
            </tr>
            {data.leaderboard
              .filter((row) => row.open === open)
              .map((row) => (
                <tr role="row" key={row.id}>
                  <th role="rowheader" scope="row">
                    <span className="results-leaderboard-rank">{row.rank}.</span>
                    {modelName(row.id)}
                    {Object.prototype.hasOwnProperty.call(partial, row.id) && " †"}
                  </th>
                  <td role="cell" data-label="ElevenLabs voice">
                    <strong>{percent(row.el_adj)}</strong>
                    <RateMark value={row.el_adj} open={open} />
                  </td>
                  <td role="cell" data-label="OpenAI voice">
                    {percent(row.oa_adj)}
                  </td>
                  <td role="cell" data-label="Human">
                    <Score value={row.human ?? partial[row.id]?.human_rate ?? null} decimals={0} />
                    {row.human === null && partial[row.id]?.human_rate !== undefined && " †"}
                    {row.human_ci && <HumanInterval interval={row.human_ci} />}
                  </td>
                  <td role="cell" data-label="Mini-50">
                    <Score value={row.mini} decimals={0} />
                  </td>
                  <td role="cell" data-label="$/audio hr">
                    {row.price ?? <span aria-label="Not supplied">—</span>}
                  </td>
                </tr>
              ))}
          </tbody>
        ))}
      </table>
    </MeasuredFigure>
  );
}

type RateListRow = { label: string; value: number; detail?: string };

function confidenceInterval(bounds: readonly [number, number]) {
  return `95% CI: ${bounds.map((value) => percent(value, 1)).join("–")}`;
}

function RateRows({ rows, decimals = 0 }: { rows: RateListRow[]; decimals?: number }) {
  return (
    <dl className="results-rate-list">
      {rows.map(({ label, value, detail }) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>
            <RateMark value={value} />
            <span>{percent(value, decimals)}</span>
            {detail && <small className="results-rate-detail">{detail}</small>}
          </dd>
        </div>
      ))}
    </dl>
  );
}

export function PatternFigure({
  data,
  screening,
}: {
  data: RoundOneData;
  screening: ScreeningData | null;
}) {
  const patterns: RateListRow[] = data.figures.patterns.map(({ pattern, rate }) => ({
    label: `Pattern ${pattern}`,
    value: rate,
  }));
  const useScreening = screening && !data.figures.patterns.some(({ pattern }) => pattern === "3");
  if (useScreening) {
    patterns.push({
      label: "Pattern 3",
      value: screening.pattern3.rate,
      detail: `Round 1 screening (${confidenceInterval(screening.pattern3.ci95)})`,
    });
  }
  return (
    <MeasuredFigure
      id="FIG-05"
      title="Pass rate by switch pattern"
      caption={
        <>
          Adjudicated pass rates on the ElevenLabs voice without a language hint, ordered from
          highest to lowest.
          {useScreening &&
            " The final summary does not report Pattern 3; its labeled rate is from Round 1 screening and reflects the earlier model panel."}
        </>
      }
    >
      <RateRows rows={patterns.sort((a, b) => b.value - a.value)} decimals={1} />
    </MeasuredFigure>
  );
}

export function LanguageFigure({ data }: { data: ScreeningData }) {
  const names = { es: "Spanish", id: "Indonesian", ja: "Japanese", ko: "Korean", zh: "Mandarin" };
  const rows = (Object.keys(names) as (keyof typeof names)[]).map((id) => ({
    label: names[id],
    value: data.by_language.avg_adjudicated[id],
    detail: confidenceInterval(data.by_language.pooled_ci95[id]),
  }));
  return (
    <MeasuredFigure
      id="FIG-06"
      title="Pass rate by language"
      caption={
        <>
          Round 1 screening results. Model-weighted mean adjudicated pass rates across{" "}
          {data.models.length} full-coverage models on the ElevenLabs voice without a language hint.
          The final summary does not report overall rates by language.
        </>
      }
    >
      <RateRows rows={rows.sort((a, b) => b.value - a.value)} decimals={1} />
    </MeasuredFigure>
  );
}

export function IsolatedMissFigure({ data }: { data: ScreeningData }) {
  const result = data.only_key_wrong;
  const detail = (only: number, failed: number) =>
    `${only.toLocaleString("en-US")} of ${failed.toLocaleString("en-US")}`;
  return (
    <MeasuredFigure
      id="FIG-04b"
      title="Isolated switched-word failures"
      caption={
        <>
          Round 1 screening results. In {percent(result.share)} of failed Spanish and Indonesian
          transcripts ({detail(result.latin_failures_only_key_wrong, result.latin_failures)}), the
          error was confined to the switched word. The analysis covers {result.n_models}{" "}
          full-coverage models. Each recording can contribute a failure for each model. Case and
          punctuation are normalized.
        </>
      }
    >
      <RateRows
        decimals={1}
        rows={[
          {
            label: "All patterns",
            value: result.share,
            detail: detail(result.latin_failures_only_key_wrong, result.latin_failures),
          },
          ...(["1a", "1b", "2a", "2b", "3"] as const).map((pattern) => {
            const [only, failed, value] = result.by_category[pattern];
            return { label: `Pattern ${pattern}`, value, detail: detail(only, failed) };
          }),
        ]}
      />
    </MeasuredFigure>
  );
}

function ComparisonTable({
  headers,
  rows,
}: {
  headers: readonly [string, string, string];
  rows: { model: string; values: readonly [ReactNode, ReactNode, ReactNode] }[];
}) {
  return (
    <table role="table" className="results-data-table results-comparison-table">
      <thead role="rowgroup">
        <tr role="row">
          <th role="columnheader" scope="col">
            Model
          </th>
          {headers.map((label) => (
            <th role="columnheader" scope="col" key={label}>
              {label}
            </th>
          ))}
        </tr>
      </thead>
      <tbody role="rowgroup">
        {rows.map(({ model, values }) => (
          <tr role="row" key={model}>
            <th role="rowheader" scope="row">
              {modelName(model)}
            </th>
            {headers.map((label, index) => (
              <td role="cell" data-label={label} key={label}>
                {values[index]}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export function FinalLeaderboardFigure({ data }: { data: RoundOneData }) {
  const { overview, partial_coverage: partial } = data.figures;
  const wispr = partial["wispr-flow"];
  const rows = data.leaderboard
    .flatMap((row) => (row.human === null ? [] : [{ ...row, human: row.human }]))
    .sort((a, b) => b.human - a.human || a.rank - b.rank);
  return (
    <MeasuredFigure
      id="FIG-10"
      title="Final leaderboard: human and synthetic speech"
      caption={
        <>
          Models are ordered by adjudicated pass rates on the {overview.human_scripts} human
          recordings used for the leaderboard, with 95% confidence intervals. Synthetic scores are
          from the separate {overview.scripts.toLocaleString("en-US")}-sentence benchmark and are
          not paired with the human scores. † Soniox used fewer OpenAI clips.{" "}
          {wispr?.human_rate !== undefined && wispr.human_clips !== undefined && (
            <>
              Wispr Flow scored {percent(wispr.human_rate, 0)} on its {wispr.human_clips}-clip human
              run and is not ranked in this table.
            </>
          )}
        </>
      }
    >
      <ComparisonTable
        headers={["Human", "ElevenLabs voice", "OpenAI voice"]}
        rows={rows.map((row) => ({
          model: row.id,
          values: [
            <>
              <strong>{percent(row.human, 0)}</strong>
              {row.human_ci && <HumanInterval interval={row.human_ci} />}
              <RateMark value={row.human} open={row.open} />
            </>,
            percent(row.el_adj),
            percent(row.oa_adj) + (Object.prototype.hasOwnProperty.call(partial, row.id) ? " †" : ""),
          ],
        }))}
      />
    </MeasuredFigure>
  );
}

export function GradingGapFigure({ data }: { data: RoundOneData }) {
  return (
    <MeasuredFigure
      id="FIG-07"
      title="Strict and adjudicated pass rates"
      caption="Results use the ElevenLabs voice without a language hint. Strict grading accepts listed native spellings after normalization. Adjudication does not accept translations. Intervals apply to the strict rates only. † Partial coverage."
    >
      <ComparisonTable
        headers={["Strict", "Strict 95% CI", "Adjudicated"]}
        rows={data.leaderboard.map((row) => ({
          model: row.id,
          values: [
            percent(row.el_strict.rate) +
              (Object.prototype.hasOwnProperty.call(data.figures.partial_coverage, row.id) ? " †" : ""),
            row.el_strict.ci95.map((value) => percent(value)).join("–"),
            percent(row.el_adj),
          ],
        }))}
      />
    </MeasuredFigure>
  );
}

export function HintFigure({ data }: { data: RoundOneData }) {
  const { overall, clause_switch: clause, models, per_model: examples } = data.figures.hints;
  const interval = (values: readonly number[]) => values.map(percentagePoints).join(" to ");
  return (
    <MeasuredFigure
      id="FIG-08"
      title="Effect of language hints"
      caption={
        <>
          Across {models} models, adding a language hint increased the pass rate by{" "}
          {percentagePoints(overall.difference)} (95% CI {interval(overall.ci95)}). Clause switches
          improved by {percentagePoints(clause.difference)} (95% CI {interval(clause.ci95)}). The
          rows show the per-model effects reported in the final summary. APIs accept different hint
          types.
        </>
      }
    >
      <dl className="results-effect-list">
        {examples.map(({ model, difference }) => (
          <div key={model}>
            <dt>{modelName(model)}</dt>
            <dd>{percentagePoints(difference)}</dd>
          </div>
        ))}
      </dl>
    </MeasuredFigure>
  );
}

export function VoiceFigure({ data }: { data: RoundOneData }) {
  const { difference, ci95, kendall_tau: tau } = data.figures.voice_drop;
  return (
    <MeasuredFigure
      id="FIG-13"
      title="Effect of synthetic voice"
      caption={
        <>
          All {data.figures.overview.full_coverage_systems} full-coverage models scored lower on the
          OpenAI voice than on the ElevenLabs voice, without language hints. The mean reduction was{" "}
          {Math.round(difference * 100)} percentage points (95% CI{" "}
          {ci95.map((value) => Math.round(value * 100)).join("–")} points). Model rankings remained
          similar (Kendall τ = {tau.toFixed(2)}).
        </>
      }
    >
      <ComparisonTable
        headers={["ElevenLabs voice", "OpenAI voice", "Change"]}
        rows={fullCoverageResults(data).map((row) => ({
          model: row.id,
          values: [
            percent(row.el_adj),
            percent(row.oa_adj),
            percentagePoints(row.oa_adj - row.el_adj),
          ],
        }))}
      />
    </MeasuredFigure>
  );
}

export function RateAxis() {
  return (
    <div className="results-rate-axis" aria-hidden="true">
      {[0, 0.25, 0.5, 0.75, 1].map((tick) => (
        <span key={tick} style={{ left: percent(tick) }}>
          {percent(tick, 0)}
        </span>
      ))}
    </div>
  );
}

function ScreeningRateMark({ value, partial }: { value: number; partial?: boolean }) {
  return (
    <svg
      className="results-row-plot"
      viewBox="0 0 100 16"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <rect x={0} y={4} width={100} height={8} className="results-bar-track" />
      <rect
        x={0}
        y={4}
        width={value * 100}
        height={8}
        className={partial ? "results-bar-partial" : "results-bar"}
      />
    </svg>
  );
}

export function ErrorScatterFigure({ data }: { data: ScreeningData }) {
  const rows = [...data.models].sort((a, b) => b.adjudicated - a.adjudicated);
  return (
    <MeasuredFigure
      id="FIG-04"
      title="Full-clip error and switched-phrase recovery"
      caption={
        <>
          Round 1 screening results. Mean full-clip MER and adjudicated pass rate for{" "}
          {data.models.length} full-coverage models ({data.scripts.toLocaleString("en-US")} clips
          each), ordered by screening pass rate. Lower MER and higher pass rate are better; the
          metrics measure different things.
        </>
      }
    >
      <div
        className="results-error-comparison"
        role="group"
        aria-label="Full-clip MER and adjudicated pass rate by model"
      >
        <div className="results-error-columns" aria-hidden="true">
          <span>Model</span>
          <span>
            Mean MER ↓<RateAxis />
          </span>
          <span>
            Pass rate ↑<RateAxis />
          </span>
        </div>
        {rows.map((row) => (
          <div className="results-error-row" key={row.model}>
            <span className="results-row-label">{modelName(row.model)}</span>
            <span className="results-error-cell results-mer-cell">
              <span className="results-mobile-measure">MER ↓</span>
              <ScreeningRateMark value={row.mean_mer} partial />
              <span>{percent(row.mean_mer)}</span>
            </span>
            <span className="results-error-cell">
              <span className="results-mobile-measure">Pass ↑</span>
              <ScreeningRateMark value={row.adjudicated} />
              <span>{percent(row.adjudicated)}</span>
            </span>
          </div>
        ))}
      </div>
      <details className="results-data-details">
        <summary>View exact values</summary>
        <div
          className="results-table-scroll"
          tabIndex={0}
          role="region"
          aria-label="Full-clip error and switched-phrase recovery"
        >
          <table role="table" className="results-data-table">
            <thead role="rowgroup">
              <tr role="row">
                <th role="columnheader" scope="col">
                  Model
                </th>
                <th role="columnheader" scope="col">
                  Mean MER
                </th>
                <th role="columnheader" scope="col">
                  Pass
                </th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              {rows.map((row) => (
                <tr role="row" key={row.model}>
                  <th role="rowheader" scope="row">
                    {modelName(row.model)}
                  </th>
                  <td role="cell" data-label="Mean MER">
                    {percent(row.mean_mer)}
                  </td>
                  <td role="cell" data-label="Pass rate">
                    {percent(row.adjudicated)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </MeasuredFigure>
  );
}

export function CaseOutputsFigure({ data }: { data: ScreeningData }) {
  const rows = [...data.case_mes].sort(
    (a, b) =>
      Number(b.pass_adjudicated) - Number(a.pass_adjudicated) ||
      modelName(a.model).localeCompare(modelName(b.model)),
  );
  return (
    <MeasuredFigure id="FIG-09" title="Model outputs on the same clip" caption={null}>
      <div
        className="results-table-scroll"
        tabIndex={0}
        role="region"
        aria-label="Transcripts by model for the worked example"
      >
        <table role="table" className="results-data-table results-case-table">
          <caption>
            Round 1 screening results. All models received the same ElevenLabs TTS clip (es-1a-048)
            without a language hint. Transcripts preserve original capitalization and punctuation.
            Soniox stt-async-v6 produced “mess” and is counted as a failure.
          </caption>
          <thead role="rowgroup">
            <tr role="row">
              <th role="columnheader" scope="col">
                Model
              </th>
              <th role="columnheader" scope="col">
                Raw transcript
              </th>
              <th role="columnheader" scope="col">
                Strict
              </th>
              <th role="columnheader" scope="col">
                Adjudicated
              </th>
              <th role="columnheader" scope="col">
                Output
              </th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            {rows.map((row) => {
              const status = row.pass_adjudicated
                ? "correct"
                : row.fail_label === "translated"
                  ? "translated"
                  : "meaning lost";
              return (
                <tr role="row" key={row.model}>
                  <th role="rowheader" scope="row">
                    {modelName(row.model)}
                  </th>
                  <td role="cell" data-label="Raw transcript">
                    {row.text.split(/\b(mess|month|mes)\b/i).map((part, index) =>
                      /^(mess|month|mes)$/i.test(part) ? (
                        <mark
                          key={index}
                          className={`results-target results-target-${status.replace(/ /g, "-")}`}
                        >
                          {part}
                        </mark>
                      ) : (
                        part
                      ),
                    )}
                  </td>
                  <td role="cell" data-label="Strict">
                    {row.pass_strict ? "Pass" : "Fail"}
                  </td>
                  <td role="cell" data-label="Adjudicated">
                    {row.pass_adjudicated ? "Pass" : "Fail"}
                  </td>
                  <td role="cell" data-label="Output">
                    {status}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </MeasuredFigure>
  );
}

export function FailureModesFigure({ data }: { data: RoundOneData }) {
  const { total, phonetic, phonetic_ci95, dropped, translated } = data.figures.failures;
  return (
    <MeasuredFigure
      id="FIG-11"
      title="How models fail"
      caption={
        <>
          The three most common failure types among {total.toLocaleString("en-US")} failed keys from
          full-coverage models on the ElevenLabs voice without a language hint. The
          phonetic-substitution share has a 95% CI of{" "}
          {phonetic_ci95.map((value) => percent(value, 0)).join("–")}. The transcript excerpts are
          from different clips; they are not a head-to-head comparison.
        </>
      }
    >
      <RateRows
        rows={[
          { label: "Phonetic substitution", value: phonetic },
          { label: "Dropped", value: dropped },
          { label: "Translated", value: translated },
        ]}
      />
      <dl className="results-effect-list">
        {data.figures.examples.map(({ reference, language, output, model }) => (
          <div key={reference}>
            <dt lang={language}>{reference}</dt>
            <dd>
              {output}
              {model && ` (${modelName(model)})`}
            </dd>
          </div>
        ))}
      </dl>
    </MeasuredFigure>
  );
}
