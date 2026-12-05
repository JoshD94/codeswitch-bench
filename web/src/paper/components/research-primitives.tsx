export interface TranscriptOutput {
  model: string;
  target: string;
  outcome: "meaning lost" | "translated" | "correct";
}
const defaultOutputs: TranscriptOutput[] = [
  { model: "Model A", target: "mess", outcome: "meaning lost" },
  { model: "Model B", target: "month", outcome: "translated" },
];
export function TranscriptDiff({
  outputs = defaultOutputs,
  caption = "Both substitutions yield 9.09% WER. The translation preserves the target’s meaning, whereas the phonetic substitution does not. Neither preserves the switched word.",
}: {
  outputs?: TranscriptOutput[];
  caption?: string;
}) {
  const prefix = "The vendor promised the shipment by the end of the ";
  return (
    <figure className="transcript-diff">
      <dl>
        <div className="transcript-reference">
          <dt>Reference</dt>
          <dd>
            {prefix}
            <span className="target-word" lang="es">
              mes
            </span>
            .
          </dd>
        </div>
        {outputs.map(({ model, target, outcome }) => (
          <div key={model}>
            <dt>{model}</dt>
            <dd>
              {prefix}
              <mark
                className={`diff-${outcome === "meaning lost" ? "lost" : outcome}`}
                lang={target === "mes" ? "es" : "en"}
              >
                {target}
              </mark>
              .{" "}
              <span
                className={`outcome-label label-${outcome === "meaning lost" ? "lost" : outcome}`}
              >
                {outcome}
              </span>
            </dd>
          </div>
        ))}
      </dl>
      <figcaption>{caption}</figcaption>
    </figure>
  );
}
