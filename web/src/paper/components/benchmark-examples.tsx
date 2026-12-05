import {
  benchmarkExamples,
  exampleTaskRevision,
  type BenchmarkExample,
  type ExampleLanguage,
} from "@/paper/content/benchmark-examples";
import { patterns, site } from "@/paper/content/research";
import "./benchmark-examples.css";

type PatternId = (typeof patterns)[number]["id"];

export function BenchmarkSentence({
  example,
  language,
  pattern,
}: {
  example: BenchmarkExample;
  language: ExampleLanguage;
  pattern: PatternId;
}) {
  const isNonEnglishFrame = pattern === "2a" || pattern === "2b";
  const targetStart = example.text.indexOf(example.switched);
  const after = example.text.slice(targetStart + example.switched.length);
  return (
    <span
      className="benchmark-sentence"
      lang={isNonEnglishFrame ? language : "en"}
      data-task-id={example.id}
    >
      {example.text.slice(0, targetStart)}
      <span lang={isNonEnglishFrame ? "en" : language}>
        <span className="target-word">{example.switched}</span>
        {pattern === "3" && after}
      </span>
      {pattern !== "3" && after}
    </span>
  );
}

export function BenchmarkExampleSource({
  example,
  language,
}: {
  example: BenchmarkExample;
  language: ExampleLanguage;
}) {
  return (
    <a href={`${site.repo}/blob/${exampleTaskRevision}/tasks/${language}.jsonl#L${example.line}`}>
      {example.id}
    </a>
  );
}

export function BenchmarkCoverageFigure() {
  return (
    <figure className="benchmark-coverage" data-figure-id="FIG-01">
      <table role="table">
        <caption>Coverage across patterns and languages</caption>
        <thead role="rowgroup">
          <tr role="row">
            <th role="columnheader" scope="col">
              Language
            </th>
            {patterns.map(({ id }) => (
              <th key={id} role="columnheader" scope="col">
                {id}
              </th>
            ))}
          </tr>
        </thead>
        <tbody role="rowgroup">
          {(Object.keys(benchmarkExamples) as ExampleLanguage[]).map((language) => {
            const { name, examples } = benchmarkExamples[language];
            return (
              <tr key={language} role="row">
                <th role="rowheader" scope="row">
                  {name}
                </th>
                {patterns.map(({ id }) => (
                  <td key={id} role="cell">
                    <span className="benchmark-coverage-mobile-label" aria-hidden="true">
                      {id}
                    </span>
                    <BenchmarkSentence example={examples[id]} language={language} pattern={id} />
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
      <figcaption>
        <span className="figure-id">Figure 1.</span> One benchmark sentence per language and
        pattern. Underlining marks the switched word or phrase.
      </figcaption>
    </figure>
  );
}
