import { pipeline } from "@/paper/content/pipeline-grader";
import { modelName } from "@/paper/lib/model-names";
import { roundOneData, type RoundOneData } from "@/paper/lib/round-one-data";
import { StatusBadge, UnderConstruction } from "@/paper/components/research-primitives";
import "./pipeline-grader.css";

const count = (value: number) => value.toLocaleString("en-US");

function PipelineFigure({
  overview,
}: {
  overview: RoundOneData["figures"]["overview"] | undefined;
}) {
  return (
    <figure
      className="pipeline-figure"
      data-figure-id="FIG-02"
      aria-labelledby="pipeline-figure-title"
    >
      <div className="pipeline-figure-title" id="pipeline-figure-title">
        <span>FIG-02</span> Pipeline diagram
      </div>
      <div className="pipeline-flow">
        <div className="pipeline-stage">
          <h3>
            <small>Stage 1 · Done</small>Screening
          </h3>
          <ol aria-label="Screening steps">
            <li>
              <span className="pipeline-step-number" aria-hidden="true">
                01
              </span>
              LLM-written scripts
            </li>
            <li>
              <span className="pipeline-step-number" aria-hidden="true">
                02
              </span>
              ElevenLabs TTS audio
            </li>
            <li>
              <span className="pipeline-step-number" aria-hidden="true">
                03
              </span>
              {overview ? `${overview.systems} STT systems` : "STT systems"}
            </li>
            <li>
              <span className="pipeline-step-number" aria-hidden="true">
                04
              </span>
              Auto-grade
            </li>
          </ol>
          {overview && <p className="pipeline-stage-note">{count(overview.scripts)} scripts</p>}
        </div>
        <div className="pipeline-selection">
          <svg viewBox="0 0 48 48" fill="none" aria-hidden="true">
            <path
              d="M4 8 27 20v8L4 40M27 24h17m-6-6 6 6-6 6"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
          <span>Select cases that split models</span>
        </div>
        <div className="pipeline-stage pipeline-stage-pending">
          <h3>
            <small>Stage 2</small>Final benchmark
            <StatusBadge status="in-progress" />
          </h3>
          <div className="pipeline-audio-pair" aria-label="Two subsets of the full benchmark">
            <p className="pipeline-pending-node">
              Human set<small>101 sentences · human and both synthetic voices</small>
            </p>
            <p className="pipeline-pending-node">
              Mini-50<small>50 sentences · ElevenLabs voice</small>
            </p>
          </div>
          <p className="pipeline-pending-node">Same models, same grader</p>
        </div>
      </div>
      <figcaption>{pipeline.figureCaption}</figcaption>
    </figure>
  );
}

export function PipelineSection() {
  const overview = roundOneData?.figures.overview;
  const models = roundOneData?.leaderboard ?? [];
  return (
    <section
      id="pipeline"
      className="showcase-section pipeline-grader-section"
      aria-labelledby="pipeline-title"
    >
      <div className="section-title-row">
        <h2 id="pipeline-title">4. Pipeline</h2>
      </div>
      <p>{pipeline.intro}</p>
      <div className="pg-table-scroll" role="region" aria-label="Test sets" tabIndex={0}>
        <table className="pg-table">
          <caption>Test sets</caption>
          <thead>
            <tr>
              <th scope="col">Set</th>
              <th scope="col">Size</th>
              <th scope="col">Audio</th>
              <th scope="col">Purpose</th>
            </tr>
          </thead>
          <tbody>
            {pipeline.testSets.map((set) => (
              <tr key={set.name}>
                <th scope="row">{set.name}</th>
                <td>{set.size}</td>
                <td>{set.audio}</td>
                <td>{set.purpose}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <PipelineFigure overview={overview} />

      <div className="pg-subsection">
        <h3>Stage 1: Screening</h3>
        {overview && (
          <p>
            An LLM generated {count(overview.scripts)} code-switched scripts covering all five
            patterns and languages. In the main condition, {overview.full_coverage_systems} of{" "}
            {overview.systems} speech-to-text systems covered all clips synthesized with the
            ElevenLabs voice and transcribed without a language hint.
          </p>
        )}
        <p>{pipeline.screeningFinding}</p>
        <h4>Models evaluated in Round 1</h4>
        <dl>
          <div className="pipeline-model-group">
            <dt>Closed models (API)</dt>
            <dd>
              <ul className="pipeline-model-list" role="list">
                {models
                  .filter((model) => !model.open)
                  .map(({ id }) => (
                    <li key={id}>{modelName(id)}</li>
                  ))}
              </ul>
            </dd>
          </div>
          <div className="pipeline-model-group">
            <dt>Open models</dt>
            <dd>
              <ul className="pipeline-model-list" role="list">
                {models
                  .filter((model) => model.open)
                  .map(({ id }) => (
                    <li key={id}>{modelName(id)}</li>
                  ))}
              </ul>
            </dd>
          </div>
        </dl>
      </div>

      <div className="pg-subsection">
        <h3>Stage 2: Final benchmark</h3>
        <UnderConstruction
          title={pipeline.finalStage.title}
          description={pipeline.finalStage.description}
          items={[...pipeline.finalStage.steps]}
        />
        <div
          className="pg-table-scroll"
          role="region"
          aria-label="Recording assignments"
          tabIndex={0}
        >
          <table className="pg-table">
            <caption>Human recording assignments by language and speaker</caption>
            <thead>
              <tr>
                <th scope="col">Language</th>
                <th scope="col">Speaker</th>
              </tr>
            </thead>
            <tbody>
              {pipeline.speakers.map((assignment) => (
                <tr key={assignment.language}>
                  <th scope="row">{assignment.language}</th>
                  <td>{assignment.speaker}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <h4>Why both TTS and human audio</h4>
        <p>{pipeline.pairing}</p>
      </div>
    </section>
  );
}
