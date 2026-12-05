import { Tool } from "react-feather";
import type { ReactNode } from "react";

export function PlaceholderChip({ label, todo }: { label: string; todo: string }) {
  return (
    <span className="placeholder-chip" title={todo}>
      {label}
    </span>
  );
}

export function StatusBadge({ status }: { status: "in-progress" | "under-construction" }) {
  return (
    <span className="status-badge">
      {status === "under-construction" && <Tool size={13} aria-hidden="true" />}
      {status === "under-construction" ? "Under construction · updating today" : "In progress"}
    </span>
  );
}

export function UnderConstruction({
  title,
  titleId,
  description,
  items,
  children,
}: {
  title: string;
  titleId?: string;
  description: string;
  items?: { label: string; done: boolean }[];
  children?: ReactNode;
}) {
  return (
    <div className="construction-block">
      <StatusBadge status="under-construction" />
      <h3 id={titleId}>{title}</h3>
      <p>{description}</p>
      {items && (
        <ul className="construction-checklist">
          {items.map(({ label, done }) => (
            <li key={label}>
              <span className={`check-square ${done ? "is-done" : ""}`} aria-hidden="true">
                {done ? "✓" : ""}
              </span>
              <span>
                <span className="sr-only">{done ? "Complete: " : "Remaining: "}</span>
                {label}
              </span>
            </li>
          ))}
        </ul>
      )}
      {children}
    </div>
  );
}

export function FigureSlot({
  id,
  title,
  caption,
  table = false,
  className = "",
}: {
  id: string;
  title: string;
  caption: string;
  table?: boolean;
  className?: string;
}) {
  return (
    <figure className={`figure-slot ${className}`} data-figure-id={id}>
      <div className={`figure-space ${table ? "figure-table-space" : ""}`}>
        <span className="figure-id">{id}</span>
        <h3>{title}</h3>
        <p>Figure coming soon</p>
      </div>
      <figcaption>
        <span className="figure-id">{id}</span> {caption}
      </figcaption>
    </figure>
  );
}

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
