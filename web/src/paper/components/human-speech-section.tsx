import type { ReactNode } from "react";
import { modelName } from "@/paper/lib/model-names";
import { humanSpeechData, type HumanSpeechData } from "@/paper/lib/human-speech-data";
import "./human-speech-section.css";

const pct = (value: number) => `${Math.round(value * 100)}%`;
const pp = (value: number) => {
  const points = Math.round(value * 100);
  return `${points > 0 ? "+" : points < 0 ? "−" : ""}${Math.abs(points)}`;
};
const difference = ([value, low, high]: readonly [number, number, number]) =>
  `${pp(value)} pp (${pp(low)} to ${pp(high)})`;

function HumanFigure({
  id,
  title,
  caption,
  children,
}: {
  id: string;
  title: string;
  caption: ReactNode;
  children: ReactNode;
}) {
  return (
    <figure
      className="results-measured-figure human-figure"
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

function RateAxis() {
  return (
    <div className="results-rate-axis" aria-hidden="true">
      {[0, 0.25, 0.5, 0.75, 1].map((tick) => (
        <span key={tick} style={{ left: pct(tick) }}>
          {pct(tick)}
        </span>
      ))}
    </div>
  );
}

const voices = [
  { key: "human", label: "Human recording" },
  { key: "elevenlabs", label: "ElevenLabs voice" },
  { key: "openai", label: "OpenAI voice" },
] as const;

type VoiceRow = { label: string; human: number; elevenlabs: number; openai: number };

function VoiceRates({ rows, group }: { rows: VoiceRow[]; group: string }) {
  return (
    <>
      <p className="results-chart-legend">
        {voices.map(({ key, label }) => (
          <span key={key}>
            <i className={`human-dot human-dot-${key}`} />
            {label}
          </span>
        ))}
      </p>
      <div
        className="results-row-chart human-voice-chart"
        role="group"
        aria-label="Pass rate by audio source"
      >
        <div className="results-chart-columns" aria-hidden="true">
          <span>{group}</span>
          <RateAxis />
          <span>Human · ElevenLabs · OpenAI</span>
        </div>
        {rows.map((row) => {
          const values = voices.map(({ key }) => row[key]);
          const low = Math.min(...values);
          return (
            <div className="results-chart-row" key={row.label}>
              <span className="results-row-label">{row.label}</span>
              <div className="results-pair-plot" aria-hidden="true">
                <span
                  className="results-pair-line"
                  style={{ left: pct(low), width: pct(Math.max(...values) - low) }}
                />
                {voices.map(({ key }) => (
                  <i
                    key={key}
                    className={`human-dot human-dot-${key}`}
                    style={{ left: pct(row[key]) }}
                  />
                ))}
              </div>
              <span className="results-row-value">
                {voices.map(({ key, label }, index) => (
                  <span key={key}>
                    {index > 0 && <span aria-hidden="true"> · </span>}
                    <span className="sr-only">{label}: </span>
                    {pct(row[key])}
                  </span>
                ))}
              </span>
            </div>
          );
        })}
        <p className="results-axis-title">Adjudicated pass rate</p>
      </div>
    </>
  );
}

function ModelFigure({ data }: { data: HumanSpeechData }) {
  const rows = [...data.models].sort(
    (a, b) => b.human - a.human || a.elevenlabs_rank - b.elevenlabs_rank,
  );
  return (
    <HumanFigure
      id="FIG-10b"
      title="Pass rate on human recordings by model"
      caption={
        <>
          Adjudicated pass rate on the human set, without a language hint, for the {rows.length}{" "}
          models with human runs. Whiskers show 95% bootstrap confidence intervals; models marked
          “open” have open weights. The final column gives each model’s rank on the full benchmark
          with the ElevenLabs voice. Wispr Flow, evaluated on subsets of the synthetic audio, passed{" "}
          {pct(data.wispr_flow.human)} of the {data.wispr_flow.clips} human clips and is not shown.
        </>
      }
    >
      <div
        className="results-row-chart human-model-chart"
        role="group"
        aria-label="Pass rate on human recordings by model"
      >
        <div className="results-chart-columns" aria-hidden="true">
          <span>Model</span>
          <RateAxis />
          <span>Rate · 95% CI</span>
          <span>Rank</span>
        </div>
        {rows.map((row) => (
          <div className="results-chart-row" key={row.model}>
            <span className="results-row-label">
              {modelName(row.model)}
              {row.open_weights && <span className="human-open-label"> · open</span>}
            </span>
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
                width={row.human * 100}
                height={8}
                className={row.open_weights ? "results-bar human-bar-open" : "results-bar"}
              />
              <g className="results-ci">
                <line x1={row.human_ci95[0] * 100} x2={row.human_ci95[1] * 100} y1={8} y2={8} />
                <line x1={row.human_ci95[0] * 100} x2={row.human_ci95[0] * 100} y1={2} y2={14} />
                <line x1={row.human_ci95[1] * 100} x2={row.human_ci95[1] * 100} y1={2} y2={14} />
              </g>
            </svg>
            <span className="results-row-value">
              {pct(row.human)}
              <small>
                <span className="sr-only">95% CI </span>[{pct(row.human_ci95[0])},{" "}
                {pct(row.human_ci95[1])}]
              </small>
            </span>
            <span className="results-row-count">
              <span className="sr-only">Rank on the ElevenLabs voice: </span>
              {row.elevenlabs_rank}
            </span>
          </div>
        ))}
        <p className="results-axis-title">Adjudicated pass rate on human recordings</p>
      </div>
    </HumanFigure>
  );
}

function DifficultyFigure({ data }: { data: HumanSpeechData }) {
  return (
    <HumanFigure
      id="FIG-10c"
      title="Human recordings and synthetic voices on the same sentences"
      caption={
        <>
          Mean adjudicated pass rate across {data.paired.models} models on {data.paired.sentences}{" "}
          sentences recorded by a person and synthesized with both voices, without a language hint.
          Differences are paired over sentences, with 95% confidence intervals. The hard and easy
          halves were selected using ElevenLabs-voice results, so that voice is favored by
          construction; the OpenAI voice played no part in selection.
        </>
      }
    >
      <VoiceRates rows={data.by_difficulty} group="Sentences" />
      <div
        className="results-table-scroll"
        role="region"
        aria-label="Paired differences"
        tabIndex={0}
      >
        <table role="table" className="results-data-table human-difference-table">
          <caption>Paired differences in pass rate, percentage points (95% CI)</caption>
          <thead role="rowgroup">
            <tr role="row">
              <th role="columnheader" scope="col">
                Sentences
              </th>
              <th role="columnheader" scope="col">
                Human − ElevenLabs
              </th>
              <th role="columnheader" scope="col">
                Human − OpenAI
              </th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            {data.by_difficulty.map((row) => (
              <tr role="row" key={row.label}>
                <th role="rowheader" scope="row">
                  {row.label}
                </th>
                <td role="cell" data-label="Human − ElevenLabs">
                  {difference(row.human_minus_elevenlabs)}
                </td>
                <td role="cell" data-label="Human − OpenAI">
                  {difference(row.human_minus_openai)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </HumanFigure>
  );
}

function ExamplesFigure({ data }: { data: HumanSpeechData }) {
  return (
    <HumanFigure
      id="FIG-10d"
      title="Sentences recovered more often from human recordings"
      caption={
        <>
          Number of models, of {data.examples.models} with human runs, that recovered the switched
          word (in bold) from each recording. On these sentences the ElevenLabs voice was recovered
          less often than the human recording of the same script.
        </>
      }
    >
      <div
        className="results-table-scroll"
        role="region"
        aria-label="Example sentences"
        tabIndex={0}
      >
        <table role="table" className="results-data-table human-examples-table">
          <thead role="rowgroup">
            <tr role="row">
              <th role="columnheader" scope="col">
                Sentence
              </th>
              <th role="columnheader" scope="col">
                Human recording
              </th>
              <th role="columnheader" scope="col">
                ElevenLabs voice
              </th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            {data.examples.rows.map((row) => (
              <tr role="row" key={row.target}>
                <th role="rowheader" scope="row" lang={row.sentence_lang ?? "en"}>
                  {row.before}
                  <strong className="human-target" lang={row.lang}>
                    {row.target}
                  </strong>
                  {row.after}
                </th>
                <td role="cell" data-label="Human recording">
                  {row.human}/{data.examples.models}
                </td>
                <td role="cell" data-label="ElevenLabs voice">
                  {row.elevenlabs}/{data.examples.models}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </HumanFigure>
  );
}

export function HumanSpeechSection() {
  const data = humanSpeechData;
  const all = data?.by_difficulty[0];
  const top = data ? [...data.models].sort((a, b) => b.human - a.human).slice(0, 4) : [];
  const hardest = data
    ? data.by_pattern.reduce((low, row) => (row.human < low.human ? row : low))
    : undefined;
  return (
    <section
      className="showcase-section results-section"
      id="human-speech"
      aria-labelledby="human-speech-title"
    >
      <h2 id="human-speech-title">8. Human speech and synthetic voices</h2>
      {data && all ? (
        <>
          <p>
            Round 1 used synthesized speech only. To test whether its results hold on real speech,
            speakers recorded a human set of {data.human_set_sentences} sentences: two hard and two
            easy sentences for each language and pattern, plus one sentence retained from an earlier
            round, with one speaker per language. Each sentence was also synthesized with the
            ElevenLabs and OpenAI voices. The paired comparison covers {data.paired.models} models
            with results on all three audio sources and {data.paired.sentences} sentences, without a
            language hint.
          </p>
          <p>
            The mean pass rate was {pct(all.human)} on human recordings, {pct(all.elevenlabs)} on
            the ElevenLabs voice and {pct(all.openai)} on the OpenAI voice. Because the hard and
            easy halves were selected using ElevenLabs-voice results, the OpenAI voice provides the
            fairer comparison: human recordings were {pp(all.human_minus_openai[0])} percentage
            points easier (95% CI {pp(all.human_minus_openai[1])} to {pp(all.human_minus_openai[2])}
            ), with similar differences on both halves.
          </p>
          <DifficultyFigure data={data} />
          <h3>Model rankings</h3>
          <p>
            Model rankings on human recordings closely followed those on synthetic speech. Kendall’s
            τ was {data.kendall_tau.human_vs_elevenlabs.toFixed(2)} between the orderings on human
            recordings and on the ElevenLabs voice, and{" "}
            {data.kendall_tau.elevenlabs_vs_openai.toFixed(2)} between the two synthetic voices. The
            four highest pass rates on human recordings were{" "}
            {top.map((row, index) => (
              <span key={row.model}>
                {index > 0 && (index === top.length - 1 ? " and " : ", ")}
                {modelName(row.model)} ({pct(row.human)})
              </span>
            ))}
            , with overlapping confidence intervals.
          </p>
          <ModelFigure data={data} />
          <h3>Patterns and languages</h3>
          {hardest && (
            <p>
              Pattern {hardest.label.split(" · ")[0]}, a foreign word in an English sentence, had
              the lowest pass rate on all three audio sources ({pct(hardest.human)} on human
              recordings). Each language was recorded by one speaker, so differences between
              languages cannot be separated from differences in speaker, accent and recording
              conditions. The human results should not be used to rank languages.
            </p>
          )}
          <HumanFigure
            id="FIG-05b"
            title="Pass rate by switching pattern and audio source"
            caption={`Mean adjudicated pass rate across ${data.paired.models} models on the human set (about 20 sentences per pattern), without a language hint.`}
          >
            <VoiceRates rows={data.by_pattern} group="Pattern" />
          </HumanFigure>
          <HumanFigure
            id="FIG-06b"
            title="Pass rate by language and audio source"
            caption={`Mean adjudicated pass rate across ${data.paired.models} models on the human set (about 20 sentences per language), without a language hint. Each language was recorded by the one speaker named beside it.`}
          >
            <VoiceRates
              rows={data.by_language.map((row) => ({
                ...row,
                label: `${row.label} · ${row.speaker}`,
              }))}
              group="Language · speaker"
            />
          </HumanFigure>
          <h3>Examples</h3>
          <p>
            On some sentences, the synthetic voice appears to have mispronounced the switched word
            and the human recording did not, and many more models recovered the word from the human
            recording.
          </p>
          <ExamplesFigure data={data} />
        </>
      ) : (
        <p role="status">
          Human-recording results are unavailable because the supplied export could not be
          validated. No illustrative results are shown.
        </p>
      )}
    </section>
  );
}
