import * as React from "react";
import { cn, SAFE_BOTTOM } from "@/lib/ad";
import { useDoubleTapGuard } from "@/lib/ad-hooks";

export function useKeyboardInset() {
  React.useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const root = document.documentElement;
    const update = () => root.style.setProperty("--ad-keyboard", `${Math.max(0, Math.round(window.innerHeight - vv.height - vv.offsetTop))}px`);
    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
      root.style.removeProperty("--ad-keyboard");
    };
  }, []);
}

const BAR_BOTTOM = `max(10px, ${SAFE_BOTTOM}, calc(var(--ad-keyboard, 0px) + 8px))`;

export function MobileBarScrim({ height, className }: { height: string; className?: string }) {
  return <div aria-hidden className={cn("pointer-events-none fixed inset-x-0 bottom-0 bg-linear-to-t from-page from-60% to-transparent", className)} style={{ height }} />;
}

export function MobileActionBar({ children, className }: { children: React.ReactNode; className?: string }) {
  const last = React.useRef(-Infinity);
  return (
    <>
      <MobileBarScrim className="z-[29] transition-[height] duration-[250ms] ease-ad" height={`calc(${BAR_BOTTOM} + 44px + 2 * var(--ad-nest) + 16px)`} />
      <div
        data-mobile-action-bar
        style={{ bottom: BAR_BOTTOM }}
        onClickCapture={(e) => {
          if (!(e.target as Element).closest("button, a")) return;
          const now = performance.now();
          if (now - last.current < 400) {
            e.preventDefault();
            e.stopPropagation();
            return;
          }
          last.current = now;
        }}
        className={cn(
          "fixed inset-x-3 z-30 flex gap-gap rounded-[calc(var(--ad-radius-control)+var(--ad-nest))] bg-surface p-nest shadow-dialog transition-[bottom] duration-[250ms] ease-ad",
          "[&>*]:h-touch [&>*]:min-w-0 [&>*]:flex-1 [&>*]:rounded-control [&>*]:text-[15px]",
          className,
        )}
      >
        {children}
      </div>
    </>
  );
}

export interface MobileFabProps extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "children"> {
  icon: React.ComponentType<{ size?: number | string; strokeWidth?: number | string }>;

  label: string;
  iconOnly?: boolean;

  above?: "tab-bar" | "none";
}

export function MobileFab({ icon: Icon, label, iconOnly = false, above = "tab-bar", className, onClick, ...props }: MobileFabProps) {
  const safe = `max(10px, ${SAFE_BOTTOM})`;
  const click = useDoubleTapGuard(onClick);
  return (
    <button
      type="button"
      aria-label={iconOnly ? label : undefined}
      data-mobile-fab
      style={{ bottom: above === "tab-bar" ? `calc(${safe} + 52px + 2 * var(--ad-nest) + 12px)` : safe }}
      className={cn(
        "fixed right-3 z-30 flex h-[52px] cursor-pointer select-none items-center justify-center gap-2 rounded-sheet bg-brand font-medium text-brand-ink shadow-dialog ad-press focus-visible:bg-brand-hover active:scale-[0.97] data-pressed:scale-[0.97] [@media(hover:hover)]:hover:bg-brand-hover",
        iconOnly ? "w-[52px]" : "pl-4 pr-5 text-[15px]",
        className,
      )}
      {...props}
      onClick={click}
    >
      <Icon size={20} strokeWidth={2} />
      {iconOnly ? null : label}
    </button>
  );
}
