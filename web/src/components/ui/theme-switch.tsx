import * as React from "react";
import { flushSync } from "react-dom";
import { Monitor, Moon, Sun } from "react-feather";
import { cn, prefersReducedMotion } from "@/lib/ad";
import { Segmented } from "@/components/ui/segmented";

export type ThemeChoice = "system" | "light" | "dark";

const CSS = `.ad-theme-switch::view-transition-old(root), .ad-theme-switch::view-transition-new(root) { animation: none; mix-blend-mode: normal; }
.ad-theme-switch::view-transition-group(ad-theme-live), .ad-theme-switch::view-transition-new(ad-theme-live) { animation: none; }
.ad-theme-switch::view-transition-old(ad-theme-live) { display: none; }`;

type VT = { ready: Promise<void>; finished: Promise<void>; skipTransition?: () => void };
type DocVT = Document & { startViewTransition?: (cb: () => void) => VT };
type Box = { left: number; top: number; right: number; bottom: number };

let running: VT | null = null;
let generation = 0;

function changedBox(within: Element | null | undefined, live: HTMLElement | null | undefined): Box {
  if (!within) return { left: 0, top: 0, right: innerWidth, bottom: innerHeight };
  const whole = within.getBoundingClientRect();
  if (!live || !within.contains(live) || within === live) return whole;
  let box: Box | null = null;
  for (const child of Array.from(within.children)) {
    if (child.contains(live) || child instanceof HTMLStyleElement) continue;
    const b = child.getBoundingClientRect();
    if (!b.width || !b.height) continue;
    box = box ? { left: Math.min(box.left, b.left), top: Math.min(box.top, b.top), right: Math.max(box.right, b.right), bottom: Math.max(box.bottom, b.bottom) } : b;
  }
  return box ?? whole;
}

const THEME_FADE = 240;

export function crossfadeTheme(apply: () => void, duration = THEME_FADE) {
  const root = document.documentElement;
  const mine = ++generation;
  running?.skipTransition?.();
  running = null;
  const done = () => {
    root.classList.remove("ad-theme-fade");
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (mine === generation) root.classList.remove("ad-theme-switch");
      }),
    );
  };
  root.classList.add("ad-theme-switch");
  const doc = document as DocVT;
  if (!doc.startViewTransition || prefersReducedMotion()) {
    flushSync(apply);
    void getComputedStyle(root).backgroundColor;
    return done();
  }
  root.classList.add("ad-theme-fade");
  const t = doc.startViewTransition(() => flushSync(apply));
  running = t;
  t.ready
    .then(() => root.animate({ opacity: [0, 1] }, { duration, easing: "ease-out", pseudoElement: "::view-transition-new(root)" }))
    .catch(() => {});
  t.finished
    .catch(() => {})
    .finally(() => {
      if (mine !== generation) return;
      running = null;
      done();
    });
}

export function switchTheme(
  apply: () => void,
  origin?: { x: number; y: number },
  { within, live }: { within?: Element | null; live?: HTMLElement | null } = {},
) {
  const root = document.documentElement;
  const mine = ++generation;
  running?.skipTransition?.();
  running = null;
  const done = () =>
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (mine === generation) root.classList.remove("ad-theme-switch");
      }),
    );
  root.classList.add("ad-theme-switch");
  const doc = document as DocVT;
  if (!doc.startViewTransition || !origin || prefersReducedMotion()) {
    if (live) live.style.viewTransitionName = "";
    flushSync(apply);
    void getComputedStyle(root).backgroundColor;
    return done();
  }
  if (live) live.style.viewTransitionName = "ad-theme-live";
  const b = changedBox(within, live);
  const t = doc.startViewTransition(() => flushSync(apply));
  running = t;
  const { x, y } = origin;
  const r0 = Math.hypot(Math.max(b.left - x, 0, x - b.right), Math.max(b.top - y, 0, y - b.bottom));
  const r1 = Math.hypot(Math.max(x - b.left, b.right - x), Math.max(y - b.top, b.bottom - y));
  t.ready
    .then(() =>
      root.animate(
        { clipPath: [`circle(${r0}px at ${x}px ${y}px)`, `circle(${r1}px at ${x}px ${y}px)`] },
        { duration: 500, easing: "cubic-bezier(0.25, 0.25, 0.75, 1)", pseudoElement: "::view-transition-new(root)" },
      ),
    )
    .catch(() => {});
  t.finished
    .catch(() => {})
    .finally(() => {
      if (mine !== generation) return;
      running = null;
      if (live) live.style.viewTransitionName = "";
      done();
    });
}

export interface ThemeSwitchProps {
  value: ThemeChoice;

  onValueChange: (value: ThemeChoice) => void;

  system?: boolean;

  iconOnly?: boolean;

  within?: React.RefObject<Element | null>;
  className?: string;
}

export function ThemeSwitch({ value, onValueChange, system = true, iconOnly, within, className }: ThemeSwitchProps) {
  const point = React.useRef<{ x: number; y: number } | null>(null);
  const host = React.useRef<HTMLDivElement>(null);
  React.useEffect(() => {
    const root = document.documentElement;
    const under = (e: MouseEvent) => {
      if (e.target !== root || !root.classList.contains("ad-theme-switch")) return null;
      return Array.from(host.current?.querySelectorAll<HTMLElement>('[role="radio"]') ?? []).find((el) => {
        const b = el.getBoundingClientRect();
        return e.clientX >= b.left && e.clientX <= b.right && e.clientY >= b.top && e.clientY <= b.bottom;
      });
    };
    const down = (e: PointerEvent) => {
      if (under(e)) point.current = { x: e.clientX, y: e.clientY };
    };
    const click = (e: MouseEvent) => under(e)?.click();
    document.addEventListener("pointerdown", down, true);
    document.addEventListener("click", click, true);
    return () => {
      document.removeEventListener("pointerdown", down, true);
      document.removeEventListener("click", click, true);
    };
  }, []);
  const opts: { value: ThemeChoice; label: string; icon: typeof Sun }[] = [
    ...(system ? [{ value: "system" as const, label: "System", icon: Monitor }] : []),
    { value: "light", label: "Light", icon: Sun },
    { value: "dark", label: "Dark", icon: Moon },
  ];
  return (
    <div
      ref={host}
      className={cn("inline-flex", className)}
      onPointerDownCapture={(e) => (point.current = { x: e.clientX, y: e.clientY })}
      onKeyDownCapture={() => (point.current = null)}
    >
      <style href="ad-theme-switch" precedence="default">
        {CSS}
      </style>
      <Segmented
        aria-label="Theme"
        value={value}
        options={opts.map((o) => ({
          value: o.value,
          "aria-label": iconOnly ? o.label : undefined,
          label: (
            <span className="inline-flex items-center gap-1.5 [&_svg]:size-[16px]">
              <o.icon />
              {iconOnly ? null : o.label}
            </span>
          ),
        }))}
        onValueChange={(v) => {
          let o = point.current;
          if (!o && document.activeElement instanceof HTMLElement) {
            const b = document.activeElement.getBoundingClientRect();
            o = { x: b.left + b.width / 2, y: b.top + b.height / 2 };
          }
          point.current = null;
          switchTheme(() => onValueChange(v), o ?? undefined, { within: within?.current, live: host.current });
        }}
      />
    </div>
  );
}
