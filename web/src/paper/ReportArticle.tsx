import { TranscriptDiff } from "@/paper/components/research-primitives";
import {
  BenchmarkCoverageFigure,
  BenchmarkExampleSource,
  BenchmarkSentence,
} from "@/paper/components/benchmark-examples";
import { benchmarkExamples, patternExampleLanguages } from "@/paper/content/benchmark-examples";
import { copy, patterns } from "@/paper/content/research";
import { teamMembers } from "@/paper/content/team";
import { PipelineSection } from "@/paper/components/pipeline-section";
import { GraderSection } from "@/paper/components/grader-section";
import { modelName } from "@/paper/lib/model-names";
import { fullCoverageResults, percent, roundOneData } from "@/paper/lib/round-one-data";
import { ResultsSections } from "@/paper/components/results-sections";
import "./article.css";

const count = (value: number) => value.toLocaleString("en-US");

export const paperTitle = "CodeSwitch Bench: Evaluating Speech-to-Text Models on Code-Switched Speech";

export function ReportArticle() {
  const topModels = roundOneData ? fullCoverageResults(roundOneData).slice(0, 4) : [];
  return (
    <article className="showcase-page" aria-labelledby="page-title">
      <section className="showcase-hero" aria-labelledby="page-title">
        <p className="eyebrow">Frontier AI Evals · Voice track · Team #42</p>
        <h1 id="page-title">{paperTitle}</h1>
        <p className="paper-authors">{teamMembers.map((member) => member.name).join(", ")}</p>
        <div className="paper-abstract">
          <h2 className="abstract-title">Abstract</h2>
          <p className="hero-intro">
            CodeSwitch Bench compares speech-to-text models on their ability to recover switched
            words and phrases separately from overall transcription accuracy. The full benchmark
            uses 1,250 sentences with two synthetic voices, supplemented by a 101-sentence human
            set. Mini-50 is the submitted 50-sentence subset. Semantic grading remains in progress.
          </p>
          {topModels.length > 0 && (
            <>
              <p className="hero-intro abstract-results">
                The four highest adjudicated pass rates in the main condition (ElevenLabs synthetic
                voice without a language hint) had overlapping confidence intervals:
              </p>
              <ol className="hero-intro abstract-ranking">
                {topModels.map(({ id, el_adj }) => (
                  <li key={id}>
                    {modelName(id)}: {percent(el_adj)}
                  </li>
                ))}
              </ol>
            </>
          )}
        </div>
        <TranscriptDiff caption="Illustrative example: a phonetic substitution and a translation can each count as one word error, although neither preserves the switched word." />
      </section>
      <section className="showcase-section" id="problem" aria-labelledby="problem-title">
        <h2 id="problem-title">1. Problem</h2>
        {copy.problem.map((p) => (
          <p key={p}>{p}</p>
        ))}
        {roundOneData ? (
          <>
            <dl className="problem-stats">
              <div>
                <dt>{count(roundOneData.figures.overview.scripts)}</dt>
                <dd>scripts, across five languages and five patterns</dd>
              </div>
              <div>
                <dt>{roundOneData.figures.overview.systems}</dt>
                <dd>systems evaluated</dd>
              </div>
              <div>
                <dt>{roundOneData.figures.overview.full_coverage_systems}</dt>
                <dd>models with full coverage</dd>
              </div>
            </dl>
          </>
        ) : (
          <p className="small-note">
            The supplied results are unavailable. No illustrative values are substituted.
          </p>
        )}
      </section>
      <section className="showcase-section" id="patterns" aria-labelledby="patterns-title">
        <h2 id="patterns-title">2. Switch patterns</h2>
        <p>
          Each test consists of one sentence with one language switch. The evaluation covers five
          patterns across five languages: Indonesian, Mandarin, Japanese, Spanish and Korean.
        </p>
        <div className="pattern-table-wrap" role="region" aria-label="Switch patterns">
          <table role="table" className="pattern-table">
            <caption>Switch patterns with one example sentence each</caption>
            <thead role="rowgroup">
              <tr role="row">
                <th role="columnheader" scope="col">
                  ID
                </th>
                <th role="columnheader" scope="col">
                  Pattern
                </th>
                <th role="columnheader" scope="col">
                  Example
                </th>
                <th role="columnheader" scope="col">
                  Source
                </th>
              </tr>
            </thead>
            <tbody role="rowgroup">
              {patterns.map((pattern) => {
                const language = patternExampleLanguages[pattern.id];
                const example = benchmarkExamples[language].examples[pattern.id];
                return (
                  <tr role="row" key={pattern.id}>
                    <th role="rowheader" scope="row" className="pattern-id" data-label="ID">
                      {pattern.id}
                    </th>
                    <td role="cell" data-label="Pattern">
                      <span className="pattern-name">{pattern.name}</span>
                      <span className="pattern-description">{pattern.description}</span>
                    </td>
                    <td role="cell" className="pattern-example" data-label="Example">
                      <BenchmarkSentence
                        example={example}
                        language={language}
                        pattern={pattern.id}
                      />
                    </td>
                    <td role="cell" className="pattern-source" data-label="Source">
                      <BenchmarkExampleSource example={example} language={language} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <BenchmarkCoverageFigure />
      </section>
      <section className="showcase-section" id="design" aria-labelledby="design-title">
        <h2 id="design-title">3. Test design</h2>
        {copy.design.map((p) => (
          <p key={p}>{p}</p>
        ))}
        <div className="sentence-comparison">
          <div>
            <h3>Predictable</h3>
            <p>
              See you at the end of the <span className="target-word">month</span>.
            </p>
            <span className="small-note">The surrounding words strongly suggest the target.</span>
          </div>
          <div>
            <h3>Low-predictability</h3>
            <p>
              <BenchmarkSentence
                example={benchmarkExamples.ko.examples["1a"]}
                language="ko"
                pattern="1a"
              />
            </p>
            <span className="small-note">
              The target is designed to be difficult to infer from context alone.
            </span>
          </div>
        </div>
      </section>
      <PipelineSection />
      <GraderSection />
      <ResultsSections />
      <section className="showcase-section team-section" id="team" aria-labelledby="team-title">
        <h2 id="team-title">12. Team</h2>
        <ul className="team-list">
          {teamMembers.map(({ name }) => (
            <li key={name}>{name}</li>
          ))}
        </ul>
      </section>
    </article>
  );
}
