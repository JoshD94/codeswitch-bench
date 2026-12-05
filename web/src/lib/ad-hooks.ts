import * as React from "react";
import { prefersReducedMotion } from "./ad";

export interface EdgeFadeOptions {

  axis?: "x" | "y" | "both";

  size?: number;

  enabled?: boolean;

  observeChild?: boolean;
}

export function useEdgeFade(ref: React.RefObject<HTMLElement | null>, { axis = "y", size = 16, enabled = true, observeChild = true }: EdgeFadeOptions = {}) {
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !enabled) return;
    const rtl = axis !== "y" && getComputedStyle(el).direction === "rtl";
    const measure = () => {
      const ys = axis !== "x" ? [el.scrollTop > 1, el.scrollTop + el.clientHeight < el.scrollHeight - 1] : [false, false];
      const left = Math.abs(el.scrollLeft);
      const xs = axis !== "y" ? [left > 1, left + el.clientWidth < el.scrollWidth - 1] : [false, false];

      const maskOf = (dir: string, [a, b]: boolean[]) => `linear-gradient(${dir}, ${a ? "transparent" : "#000"}, #000 ${size}px, #000 calc(100% - ${size}px), ${b ? "transparent" : "#000"})`;
      const parts = [ys.some(Boolean) && maskOf("to bottom", ys), xs.some(Boolean) && maskOf(rtl ? "to left" : "to right", xs)].filter(Boolean) as string[];
      const mask = parts.join(", ");
      el.style.maskImage = mask;
      el.style.setProperty("-webkit-mask-image", mask);
      el.style.maskComposite = parts.length > 1 ? "intersect" : "";
      el.style.setProperty("-webkit-mask-composite", parts.length > 1 ? "source-in" : "");
    };
    measure();
    el.addEventListener("scroll", measure, { passive: true });
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    if (observeChild && el.firstElementChild) ro.observe(el.firstElementChild);
    return () => {
      el.removeEventListener("scroll", measure);
      ro.disconnect();
      el.style.maskImage = "";
      el.style.removeProperty("-webkit-mask-image");
      el.style.maskComposite = "";
      el.style.removeProperty("-webkit-mask-composite");
    };
  }, [ref, axis, size, enabled, observeChild]);
}

export function useElementWidth<T extends HTMLElement>() {
  const ref = React.useRef<T>(null);
  const [w, setW] = React.useState(0);
  React.useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const set = () => setW(Math.round(el.getBoundingClientRect().width));
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);
  return [ref, w] as const;
}

export function useCenterSelected(trackRef: React.RefObject<HTMLElement | null>, selector: string, dep: unknown) {
  React.useEffect(() => {
    const el = trackRef.current;
    const on = el?.querySelector<HTMLElement>(selector);
    if (!el || !on) return;
    el.scrollTo({ left: Math.max(0, on.offsetLeft - (el.clientWidth - on.offsetWidth) / 2), behavior: prefersReducedMotion() ? "auto" : "smooth" });
  }, [trackRef, selector, dep]);
}

export interface PopupOpenOptions {

  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;

  guard?: number;
}

export function usePopupOpen({ open, defaultOpen = false, onOpenChange, guard = 300 }: PopupOpenOptions = {}) {
  const [inner, setInner] = React.useState(defaultOpen);
  const openedAt = React.useRef(-Infinity);
  const value = open ?? inner;
  const change = React.useRef(onOpenChange);
  change.current = onOpenChange;
  const controlled = open !== undefined;
  const setOpen = React.useCallback(
    (next: boolean, force = false) => {
      const now = performance.now();
      if (next) openedAt.current = now;
      else if (!force && now - openedAt.current < guard) return;
      if (!controlled) setInner(next);
      change.current?.(next);
    },
    [controlled, guard],
  );
  return [value, setOpen] as const;
}

export function usePressOpen(open: boolean, setOpen: (open: boolean) => void) {
  const swallow = React.useRef(false);
  return {
    onPointerDown: (e: React.PointerEvent) => {
      swallow.current = false;
      if (e.pointerType !== "mouse" || e.button !== 0 || e.ctrlKey) return;
      e.preventDefault();
      swallow.current = true;
      setOpen(!open);
    },
    onClick: (e: React.MouseEvent) => {
      if (!swallow.current || e.detail === 0) return;
      swallow.current = false;
      e.preventDefault();
    },
  };
}

export function useJustOpened(open: boolean, ms = 350) {
  const at = React.useRef(-Infinity);
  const was = React.useRef(false);
  if (open && !was.current) at.current = typeof performance === "undefined" ? 0 : performance.now();
  was.current = open;
  return React.useCallback((t: number = performance.now()) => t - at.current < ms, [ms]);
}

export function useDoubleTapGuard<A extends unknown[]>(handler: ((...args: A) => void) | undefined, ms = 400) {
  const fn = React.useRef(handler);
  fn.current = handler;
  const last = React.useRef(-Infinity);
  return React.useCallback(
    (...args: A) => {
      const now = performance.now();
      if (now - last.current < ms) return;
      last.current = now;
      fn.current?.(...args);
    },
    [ms],
  );
}

export function useMediaQuery(query: string) {
  const [on, setOn] = React.useState(() => typeof matchMedia === "function" && matchMedia(query).matches);
  React.useEffect(() => {
    const m = matchMedia(query);
    const set = () => setOn(m.matches);
    set();
    m.addEventListener("change", set);
    return () => m.removeEventListener("change", set);
  }, [query]);
  return on;
}

export function useStandalone() {
  const q = "(display-mode: standalone)";
  const read = () => typeof matchMedia === "function" && (matchMedia(q).matches || (navigator as Navigator & { standalone?: boolean }).standalone === true);
  const [on, setOn] = React.useState(read);
  React.useEffect(() => {
    const m = matchMedia(q);
    const set = () => setOn(read());
    m.addEventListener("change", set);
    return () => m.removeEventListener("change", set);
  }, []);
  return on;
}
