import { Check, X } from "react-feather";
import { grader } from "@/paper/content/pipeline-grader";
import { finalBenchmarkData } from "@/paper/lib/final-benchmark-data";
import { percent } from "@/paper/lib/round-one-data";
import { GraderLayersFigure } from "./final-benchmark-figures";
import "./pipeline-grader.css";

function GradeResult({ pass }: { pass: boolean }) {
  const Icon = pass ? Check : X;
  return (
    <span className={`grade-result ${pass ? "grade-pass" : "grade-fail"}`}>
      <Icon aria-hidden="true" />
      {pass ? "Pass" : "Fail"}
    </span>
  );
}

export function GraderSection() {
  return (
    <section
      id="grader"
      className="showcase-section pipeline-grader-section"
      aria-labelledby="grader-title"
    >
      <div className="section-title-row">
        <h2 id="grader-title">5. Grading</h2>
      </div>
      <p>{grader.intro}</p>
      <div className="grader-primary-note">
        <h3>{grader.adjudicated.title}</h3>
        <p>{grader.adjudicated.description}</p>
        <p className="small-note">{grader.adjudicated.distinction}</p>
      </div>
      <div className="grader-cards">
        <article className="grader-card" aria-labelledby="strict-title">
          <div className="grader-card-heading">
            <h3 id="strict-title">{grader.strict.title}</h3>
            <span className="grader-method">Code · deterministic</span>
          </div>
          <p>{grader.strict.description}</p>
        </article>
        <article className="grader-card" aria-labelledby="lenient-title">
          <div className="grader-card-heading">
            <h3 id="lenient-title">{grader.lenient.title}</h3>
            <span className="grader-method">Code · deterministic</span>
          </div>
          <p className="example-cjk">{grader.lenient.description}</p>
        </article>
        <article className="grader-card" aria-labelledby="adjudicated-title">
          <div className="grader-card-heading">
            <h3 id="adjudicated-title">{grader.adjudicator.title}</h3>
            <span className="grader-method">{grader.adjudicator.method}</span>
          </div>
          <p>{grader.adjudicator.description}</p>
        </article>
        <article className="grader-card" aria-labelledby="semantic-title">
          <div className="grader-card-heading">
            <h3 id="semantic-title">{grader.semantic.title}</h3>
            <span className="grader-method">{grader.semantic.method}</span>
          </div>
          <p>{grader.semantic.description}</p>
        </article>
      </div>
      <div className="pg-table-scroll" role="region" aria-label="Grading example" tabIndex={0}>
        <table
          role="table"
          className="pg-table pg-grading-table"
          aria-describedby="grading-example-note"
        >
          <caption>Illustrative grades for transcript variants of the same target</caption>
          <thead role="rowgroup">
            <tr role="row">
              <th role="columnheader" scope="col">
                Target
              </th>
              <th role="columnheader" scope="col">
                Model output
              </th>
              <th role="columnheader" scope="col">
                Strict
              </th>
              <th role="columnheader" scope="col">
                Lenient
              </th>
              <th role="columnheader" scope="col">
                Adjudicated
              </th>
              <th role="columnheader" scope="col">
                Semantic
              </th>
            </tr>
          </thead>
          <tbody role="rowgroup">
            {grader.examples.map((example) => (
              <tr role="row" key={example.output ?? "omitted"}>
                <th role="rowheader" scope="row" data-label="Target">
                  <i lang="es">mes</i>
                </th>
                <td role="cell" data-label="Model output">
                  {example.output ?? <i>(omitted)</i>}
                </td>
                <td role="cell" data-label="Strict">
                  <GradeResult pass={example.strict} />
                </td>
                <td role="cell" data-label="Lenient">
                  <GradeResult pass={example.lenient} />
                </td>
                <td role="cell" data-label="Adjudicated">
                  <GradeResult pass={example.adjudicated} />
                </td>
                <td role="cell" data-label="Semantic">
                  <GradeResult pass={example.semantic} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="pg-table-note" id="grading-example-note">
        These examples illustrate the grading rules and do not represent measured model results.
        Semantic outcomes reflect the intended rule.
      </p>
      <p>{grader.secondary}</p>
      <GraderValidation />
    </section>
  );
}

function GraderValidation() {
  const data = finalBenchmarkData?.grader;
  return (
    <div className="grader-validation" aria-labelledby="grader-validation-title">
      <h3 id="grader-validation-title">{grader.validation.title}</h3>
      {data ? (
        <>
          <p>{grader.validation.intro}</p>
          <GraderLayersFigure data={data} />
          <ul className="grader-validation-list">
            <li>
              <strong>Agreement between models.</strong> On a stratified sample of{" "}
              {data.llm_agreement.sample_n} transcripts, the Claude Haiku 5.5 adjudicator agreed
              with an independent Claude Opus 5.5 pass on {percent(data.llm_agreement.agreement)} of
              verdicts (Cohen’s κ = {data.llm_agreement.kappa.toFixed(2)}).
            </li>
            <li>
              <strong>Task validation.</strong> A validation script checked all{" "}
              {data.task_validation.rows.toLocaleString("en-US")} task rows:{" "}
              {data.task_validation.errors} errors, {data.task_validation.flagged_for_review}{" "}
              flagged for native-speaker review.
            </li>
            <li>
              <strong>Spanish review.</strong> Chimdi Ejiogu reviewed the Spanish set and proposed{" "}
              {data.spanish_review.proposed} changes; {data.spanish_review.applied} were applied and{" "}
              {data.spanish_review.reverted} were reverted with documented reasons.
            </li>
          </ul>
        </>
      ) : (
        <p role="status">
          Grader validation results are unavailable because the supplied export could not be
          validated.
        </p>
      )}
    </div>
  );
}
