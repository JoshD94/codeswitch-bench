import * as React from "react";
import { X } from "react-feather";
import { cn } from "@/lib/ad";
import { HoldLabel, SlidingPill } from "@/components/ui/sliding-pill";

export type StatusTone = "default" | "muted" | "attention";

const dot: Record<StatusTone, string> = {
  default: "bg-ink",
  muted: "bg-ink-muted",
  attention: "bg-brand",
};

export function Status({ tone = "default", children, className }: { tone?: StatusTone; children: React.ReactNode; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 whitespace-nowrap align-middle text-body text-ink", className)}>
      <span aria-hidden className={cn("size-1.5 shrink-0 rounded-full", dot[tone])} />
      {children}
    </span>
  );
}

export interface PillProps {

  tone?: "attention" | "neutral";

  dot?: StatusTone;
  children: React.ReactNode;
  className?: string;
}

export function Pill({ tone = "attention", dot: d, children, className }: PillProps) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1.5 whitespace-nowrap rounded-item px-bubble-sm align-middle text-small font-medium",
        tone === "attention" ? "bg-brand-soft text-brand-soft-ink" : "bg-fill text-ink",
        className,
      )}
    >
      {d ? <span aria-hidden className={cn("size-1.5 shrink-0 rounded-full", dot[d])} /> : null}
      {children}
    </span>
  );
}

export interface ChipProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "onClick"> {

  selected?: boolean;
  onClick?: () => void;

  onRemove?: () => void;
  size?: "default" | "sm";
}

export function Chip({ selected, onRemove, size = "default", className, children, onClick, ...props }: ChipProps) {
  const sliding = React.useContext(InChipGroup);
  const height = size === "sm" ? "h-item" : "h-control";
  if (onRemove) {
    return (
      <span className={cn("inline-flex shrink-0 items-center gap-1 rounded-control bg-fill pl-bubble pr-1.5 text-body text-ink", height, className)}>
        <span className="truncate">{children}</span>
        <button
          type="button"
          aria-label="Remove"
          onClick={onRemove}
          className="relative grid size-[20px] shrink-0 cursor-pointer place-items-center rounded-item text-ink-muted ad-press after:absolute after:-inset-[2px] hover:bg-fill-strong focus-visible:bg-fill-strong active:scale-[0.97]"
        >
          <X size={14} />
        </button>
      </span>
    );
  }
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className={cn(
        "relative inline-flex shrink-0 cursor-pointer select-none items-center gap-1.5 whitespace-nowrap rounded-control px-bubble text-body ad-press active:scale-[0.97] [&_svg]:size-[16px]",
        height,
        selected
          ?
            cn(
              "font-medium text-ink",
              !sliding &&
                "bg-fill-strong focus-visible:brightness-[0.88] dark:focus-visible:brightness-[0.78]",
            )
          : "bg-transparent text-ink-muted hover:bg-fill focus-visible:bg-fill hover:text-ink focus-visible:text-ink",
        className,
      )}
      {...props}
    >
      <HoldLabel>{children}</HoldLabel>
    </button>
  );
}

const InChipGroup = React.createContext(false);

export function ChipGroup({ className, children, ...props }: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div role="group" className={cn("relative flex flex-wrap gap-1", className)} {...props}>
      <SlidingPill selector='[aria-pressed="true"]' className="rounded-control bg-fill-strong" />
      <InChipGroup.Provider value={true}>{children}</InChipGroup.Provider>
    </div>
  );
}
