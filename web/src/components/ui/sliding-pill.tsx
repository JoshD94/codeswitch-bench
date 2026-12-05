import * as React from "react";
import { cn, prefersReducedMotion } from "@/lib/ad";

export interface SlidingPillProps {

  selector: string;

  className?: string;
}

type Box = { x: number; y: number; w: number; h: number };
const KEYS = ["x", "y", "w", "h"] as const;
const WATCH = ["aria-checked", "aria-selected", "aria-current", "aria-pressed", "data-state", "data-active", "class"];
const K = 520;
const C = 2 * Math.sqrt(K) * 0.9;

function boxIn(el: HTMLElement, host: HTMLElement): Box | null {
  if (!el.offsetWidth || !el.offsetHeight) return null;
  let x = 0;
  let y = 0;
  let n: HTMLElement | null = el;
  while (n && n !== host) {
    x += n.offsetLeft;
    y += n.offsetTop;
    const p = n.offsetParent as HTMLElement | null;
    if (p && p !== host) {
      x -= p.scrollLeft;
      y -= p.scrollTop;
    }
    n = p;
  }
  return n === host ? { x, y, w: el.offsetWidth, h: el.offsetHeight } : null;
}

export function SlidingPill({ selector, className }: SlidingPillProps) {
  const ref = React.useRef<HTMLSpanElement>(null);
  React.useLayoutEffect(() => {
    const pill = ref.current;
    const host = pill?.parentElement;
    if (!pill || !host) return;
    let cur: Box | null = null;
    let target: Box | null = null;
    let active: HTMLElement | null = null;
    const vel: Box = { x: 0, y: 0, w: 0, h: 0 };
    let raf = 0;
    let last = 0;
    let keyAt = -Infinity;
    const onKey = () => (keyAt = performance.now());

    const paint = (b: Box | null) => {
      if (!b) {
        pill.style.opacity = "0";
        return;
      }
      pill.style.opacity = "";
      pill.style.width = `${b.w}px`;
      pill.style.height = `${b.h}px`;
      pill.style.transform = `translate(${b.x}px, ${b.y}px)`;
    };
    const stop = () => {
      cancelAnimationFrame(raf);
      raf = 0;
      KEYS.forEach((k) => (vel[k] = 0));
    };
    const tick = (now: number) => {
      if (!cur || !target) return stop();
      let dt = Math.min(0.025, (now - last) / 1000);
      last = now;
      while (dt > 0) {
        const h = Math.min(dt, 1 / 240);
        for (const k of KEYS) {
          vel[k] += (-K * (cur[k] - target[k]) - C * vel[k]) * h;
          cur[k] += vel[k] * h;
        }
        dt -= h;
      }
      if (KEYS.every((k) => Math.abs(cur![k] - target![k]) < 0.25 && Math.abs(vel[k]) < 4)) {
        cur = { ...target };
        paint(cur);
        return stop();
      }
      paint(cur);
      raf = requestAnimationFrame(tick);
    };
    const ro = new ResizeObserver(() => measure());
    const measure = () => {
      const el = host.querySelector<HTMLElement>(selector);
      const moved = el !== active;
      if (moved) {
        active = el;
        ro.disconnect();
        ro.observe(host);
        if (el) ro.observe(el);
      }
      target = el ? boxIn(el, host) : null;
      if (!target) {
        stop();
        cur = null;
        return paint(null);
      }
      if (!cur || prefersReducedMotion() || (!moved && !raf) || (moved && performance.now() - keyAt < 300)) {
        stop();
        cur = { ...target };
        return paint(cur);
      }
      if (!raf) {
        last = performance.now();
        raf = requestAnimationFrame(tick);
      }
    };
    const focus = () => {
      const el = host.querySelector<HTMLElement>(selector);
      pill.toggleAttribute("data-focus", !!el && el.matches(":focus-visible"));
    };
    measure();
    focus();
    const mo = new MutationObserver((records) => {
      if (records.some((r) => r.target !== pill)) {
        measure();
        focus();
      }
    });
    mo.observe(host, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: WATCH });
    host.addEventListener("keydown", onKey);
    host.addEventListener("focusin", focus);
    host.addEventListener("focusout", focus);
    const fonts = document.fonts;
    fonts?.addEventListener?.("loadingdone", measure);
    fonts?.ready.then(measure).catch(() => {});
    return () => {
      stop();
      ro.disconnect();
      mo.disconnect();
      host.removeEventListener("keydown", onKey);
      host.removeEventListener("focusin", focus);
      host.removeEventListener("focusout", focus);
      fonts?.removeEventListener?.("loadingdone", measure);
    };
  }, [selector]);
  return (
    <span
      ref={ref}
      aria-hidden
      data-sliding-pill
      className={cn(
        "pointer-events-none absolute left-0 top-0 transition-[filter] duration-[150ms] ease-ad data-[focus]:brightness-[0.88] data-[focus]:duration-0 dark:data-[focus]:brightness-[0.78]",
        className,
      )}
    />
  );
}

export function HoldLabel({ children }: { children: React.ReactNode }) {
  return (
    <span className="ad-hold">
      <span aria-hidden>{children}</span>
      <span>{children}</span>
    </span>
  );
}
