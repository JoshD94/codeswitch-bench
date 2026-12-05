import * as React from "react";
import { ArrowDownRight, ArrowUpRight } from "react-feather";
import { cn, formatCompact, formatNumber, skeletonFill, skeletonText } from "@/lib/ad";
import { Tooltip } from "@/components/ui/tooltip";

export interface CardProps extends React.HTMLAttributes<HTMLDivElement> {

  interactive?: boolean;

  inset?: "pad" | "nest" | "none";
}

export function Card({ interactive, inset = "pad", className, ...props }: CardProps) {
  return (
    <div
      className={cn(
        "rounded-card border border-line bg-surface",
        inset === "pad" && "p-pad",
        inset === "nest" && "p-[calc(var(--ad-nest)*2)]",
        interactive && "cursor-pointer transition-[translate,scale,box-shadow] duration-[150ms] ease-ad hover:-translate-y-0.5 hover:shadow-raised focus-visible:-translate-y-0.5 focus-visible:shadow-raised active:scale-[0.99]",
        className,
      )}
      {...props}
    />
  );
}

export function CardHeader({ title, action, className }: { title: React.ReactNode; action?: React.ReactNode; className?: string }) {
  return (
    <div className={cn("flex min-h-control items-center justify-between gap-3", className)}>
      <h3 className="truncate text-title font-semibold text-ink">{title}</h3>
      {action}
    </div>
  );
}

export type MetricVariant = "tile" | "scale" | "compact" | "hero";

export interface MetricCardProps extends Omit<React.HTMLAttributes<HTMLDivElement>, "children"> {
  label: React.ReactNode;

  value: number | string;

  unit?: string;

  delta?: { value: React.ReactNode; direction: "up" | "down" };

  primary?: boolean;
  interactive?: boolean;

  variant?: MetricVariant;

  short?: boolean;

  fitTo?: number | string;

  loading?: boolean;
}

const METRIC_H = "calc(var(--ad-pad)*2 + var(--ad-text-body)*1.45 + 4px + var(--ad-text-number)*1.15)";

const groups = (v: number) => formatNumber(Math.round(v));

export function compactNumber(v: number) {
  return formatCompact(v);
}

function isShort(value: number | string) {
  if (typeof value === "number") return Math.abs(value) < 100 && Number.isInteger(value);
  return value.replace(/[^\d]/g, "").length <= 2 && value.trim().length <= 3;
}

function Pulse({ loading, onFill, onInk, children }: { loading?: boolean; onFill?: boolean; onInk?: boolean; children: React.ReactNode }) {
  if (!loading) return <>{children}</>;
  return <span className={onInk ? "ad-skel after:bg-fill" : skeletonText(onFill)}>{children}</span>;
}

const heroEm = (text: string, unit?: string) =>
  [...text].reduce((w, c) => w + (/\d/.test(c) ? 0.6 : /[.,:'\s]/.test(c) ? 0.27 : 0.68), 0) + (unit ? unit.length * 0.23 + 0.16 : 0);

const mutedOn = (primary?: boolean) => (primary ? "text-fill-strong" : "text-ink-muted");

function Delta({ delta, primary }: { delta: NonNullable<MetricCardProps["delta"]>; primary?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-0.5 whitespace-nowrap text-body tabular-nums", mutedOn(primary))}>
      {delta.direction === "up" ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
      {delta.value}
    </span>
  );
}

export function MetricCard({ label, value, unit, delta, primary, interactive, variant = "tile", short, fitTo, loading, className, style, ...props }: MetricCardProps) {
  const text = typeof value === "number" ? groups(value) : value;
  if (variant === "hero") {
    const longest = fitTo == null ? text : typeof fitTo === "number" ? groups(fitTo) : fitTo;
    return (
      <div className={cn("@container grid min-w-0 grid-cols-[minmax(0,1fr)] gap-1", className)} style={style} {...props}>
        <div className="flex min-h-6 items-center justify-between gap-3">
          <span className="truncate text-body text-ink-muted">{label}</span>
          {delta ? (
            <span
              data-shape="round"
              aria-busy={loading || undefined}
              className={cn(
                "inline-flex h-6 items-center gap-0.5 whitespace-nowrap rounded-full px-bubble-sm text-small font-medium tabular-nums",
                loading
                  ? cn(skeletonFill(), "text-transparent")
                  : primary && delta.direction === "up"
                    ? "bg-brand-soft text-brand-soft-ink"
                    : "bg-fill text-ink",
              )}
            >
              {delta.direction === "up" ? <ArrowUpRight size={14} /> : <ArrowDownRight size={14} />}
              {delta.value}
            </span>
          ) : null}
        </div>

        <span
          className="block whitespace-nowrap font-semibold leading-none tracking-[-0.035em] text-ink tabular-nums"
          style={{ fontSize: `min(72px, 15cqi, calc(100cqi / ${heroEm(longest, unit).toFixed(2)}))` }}
        >

          {unit ? <span className="mr-[0.22em] text-[length:0.34em] font-medium tracking-normal text-ink-muted">{unit}</span> : null}
          <Pulse loading={loading}>{text}</Pulse>
        </span>
      </div>
    );
  }
  const isShortValue = short ?? isShort(value);
  const muted = mutedOn(primary);
  const labelEl = <span className={cn("whitespace-nowrap text-body", muted)}>{label}</span>;
  const unitEl = unit ? <span className={cn("mr-1 text-title font-medium", muted)}>{unit}</span> : null;
  const shell = (inner: React.ReactNode, cls?: string) => (
    <Card
      interactive={interactive}
      inset="none"
      style={{ ...style, ["--ad-metric-h" as string]: METRIC_H }}
      className={cn(
        "inline-flex h-[var(--ad-metric-h)] w-fit shrink-0",
        primary && "bg-on text-on-ink [--ad-ink:var(--ad-on-ink)] [--ad-fill:var(--ad-ink-muted)]",
        cls,
        className,
      )}
      {...props}
    >
      {inner}
    </Card>
  );

  if (isShortValue && variant === "tile") {
    return shell(
      <>
        <span className="grid aspect-square h-full place-items-center rounded-control bg-fill px-1 text-[calc(var(--ad-text-number)*1.3)] font-semibold leading-none tabular-nums">
          <Pulse loading={loading} onFill>{text}</Pulse>
        </span>
        <span className="flex min-w-0 flex-col justify-center gap-0.5 pr-[calc(var(--ad-pad)-var(--ad-nest))]">
          {labelEl}
          {delta ? <Delta delta={delta} primary={primary} /> : null}
        </span>
      </>,
      "items-stretch gap-3 p-nest",
    );
  }
  if (isShortValue && variant === "scale") {
    return shell(
      <>
        <span className="flex flex-col justify-between">
          {labelEl}
          {delta ? <Delta delta={delta} primary={primary} /> : null}
        </span>
        <span className="text-[calc(var(--ad-metric-h)-var(--ad-pad)*2+6px)] font-semibold leading-[0.8] tracking-[-0.03em] tabular-nums">
          <Pulse loading={loading} onInk={primary}>{text}</Pulse>
        </span>
      </>,
      "items-end gap-5 p-pad",
    );
  }
  if (isShortValue && variant === "compact") {
    return shell(
      <>
        <span className="flex flex-col gap-0.5">
          {labelEl}
          {delta ? <Delta delta={delta} primary={primary} /> : null}
        </span>
        <span data-shape="round" className="grid size-10 shrink-0 place-items-center rounded-full bg-fill text-title font-semibold tabular-nums">
          <Pulse loading={loading} onFill>{text}</Pulse>
        </span>
      </>,
      "items-center gap-4 p-pad",
    );
  }

  let digits: React.ReactNode = text;
  let title: string | undefined;
  if (variant === "scale") {
    const m = /^(.*?)((?:\.0{3})+)$/.exec(text);
    if (m) digits = (<>{m[1]}<span className={muted}>{m[2]}</span></>);
  } else if (variant === "compact" && typeof value === "number") {
    digits = compactNumber(value);
    title = `${unit ? `${unit}\u00a0` : ""}${text}`;
  }
  const body = (
    <span className="flex flex-col justify-center gap-1">
      {labelEl}
      <span className="flex items-baseline gap-2 whitespace-nowrap">
        <span className="text-number font-semibold tabular-nums">
          <Pulse loading={loading} onInk={primary}>
            {unitEl}
            {digits}
          </Pulse>
        </span>
        {delta ? <Delta delta={delta} primary={primary} /> : null}
      </span>
    </span>
  );

  return shell(title ? <Tooltip content={title}>{body}</Tooltip> : body, "min-w-36 p-pad");
}
