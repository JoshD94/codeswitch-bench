import * as React from "react";
import { cn, SAFE_BOTTOM } from "@/lib/ad";
import { HoldLabel, SlidingPill } from "@/components/ui/sliding-pill";
import { CountBadge } from "./mobile-badge";
import { MobileBarScrim } from "./mobile-action-bar";

const IconOnly = React.createContext(false);

export interface MobileTabBarProps {
  children: React.ReactNode;

  iconOnly?: boolean;
  className?: string;
  "aria-label"?: string;
}

export function MobileTabBar({ children, iconOnly = false, className, ...aria }: MobileTabBarProps) {
  return (
    <>
    <MobileBarScrim className="z-[39]" height={`calc(max(10px, ${SAFE_BOTTOM}) + 52px + 2 * var(--ad-nest) + 16px)`} />
    <nav
      aria-label={aria["aria-label"] ?? "Tabs"}
      data-mobile-tab-bar
      style={{ bottom: `max(10px, ${SAFE_BOTTOM})` }}
      className={cn(
        "group/tb ad-on-dark fixed z-40 flex touch-manipulation items-stretch rounded-sheet bg-side p-nest shadow-dialog",
        iconOnly ? "left-1/2 -translate-x-1/2 gap-1" : "inset-x-3 justify-around",
        className,
      )}
    >
      <SlidingPill selector='[aria-current="page"]' className="rounded-[calc(var(--ad-radius-sheet)-var(--ad-nest))] bg-fill-strong group-has-[[aria-current]:focus-visible]/tb:bg-ink-muted" />
      <IconOnly.Provider value={iconOnly}>{children}</IconOnly.Provider>
    </nav>
    </>
  );
}

export interface MobileTabProps {
  icon: React.ComponentType<{ size?: number | string; strokeWidth?: number | string }>;
  label: string;
  active?: boolean;

  badge?: number;
  onClick?: () => void;
}

export function MobileTab({ icon: Icon, label, active, badge, onClick }: MobileTabProps) {
  const iconOnly = React.useContext(IconOnly);
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active ? "page" : undefined}
      aria-label={iconOnly ? label : undefined}
      className={cn(
        "group/tab relative flex cursor-pointer select-none flex-col items-center justify-center gap-0.5 rounded-[calc(var(--ad-radius-sheet)-var(--ad-nest))] transition-colors duration-[150ms] ease-ad",
        "focus-visible:text-ink [&:not([aria-current])]:focus-visible:bg-fill [&[aria-current]]:focus-visible:text-surface",
        iconOnly ? "size-[52px]" : "min-h-[52px] min-w-touch flex-1 px-1",
        active ? "text-ink" : "text-ink-muted",
      )}
    >
      <span className="relative transition-transform duration-[180ms] ease-ad group-active/tab:scale-[0.86] group-data-pressed/tab:scale-[0.86]">
        <Icon size={22} strokeWidth={1.75} />
        <CountBadge count={badge} className="absolute -right-2.5 -top-1.5" />
      </span>
      {iconOnly ? null : (
        <span className={cn("text-[11px] leading-none", active && "font-medium")}>
          <HoldLabel>{label}</HoldLabel>
        </span>
      )}
    </button>
  );
}
