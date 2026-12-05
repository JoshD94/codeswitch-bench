import * as React from "react";
import { Dialog as D } from "radix-ui";
import { cn, prefersReducedMotion, SAFE_BOTTOM, SAFE_TOP } from "@/lib/ad";
import { useJustOpened } from "@/lib/ad-hooks";

export const MobileLayer = React.createContext<HTMLElement | null>(null);

export function useReturnFocus(open: boolean) {
  const prev = React.useRef<HTMLElement | null>(null);
  const was = React.useRef(false);
  if (open && !was.current && typeof document !== "undefined") {
    const a = document.activeElement;
    prev.current = a instanceof HTMLElement && a !== document.body ? a : null;
  }
  was.current = open;
  return React.useCallback(() => {
    const p = prev.current;
    if (p?.isConnected) p.focus({ preventScroll: true });
  }, []);
}

export type Detent = number | "fit";

export interface MobileSheetProps {
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  trigger?: React.ReactElement;

  title?: React.ReactNode;
  "aria-label"?: string;

  detents?: Detent[];

  initialDetent?: number;
  children?: React.ReactNode;

  footer?: React.ReactNode;

  surface?: boolean;
  className?: string;
}

const W = 20;
const W_CLOSE = 26;

export function MobileSheet({
  open: openProp,
  onOpenChange,
  trigger,
  title,
  detents = ["fit"],
  initialDetent = 0,
  children,
  footer,
  surface = true,
  className,
  ...aria
}: MobileSheetProps) {
  const layer = React.useContext(MobileLayer);
  const [own, setOwn] = React.useState(false);
  const open = openProp ?? own;
  const early = useJustOpened(open);
  const isOpen = React.useRef(open);
  isOpen.current = open;
  const setOpen = React.useCallback(
    (o: boolean, t?: number) => {
      if (!o && (!isOpen.current || early(t))) return;
      if (onOpenChange) onOpenChange(o);
      else setOwn(o);
    },
    [onOpenChange, early],
  );
  const [mounted, setMounted] = React.useState(open);
  const shown = React.useRef({ title, children, footer });
  if (open) shown.current = { title, children, footer };
  const view = shown.current;
  const restoreFocus = useReturnFocus(open);
  const tapAt = React.useRef(-Infinity);
  const shadeDown = React.useRef(-Infinity);
  const [shield, setShield] = React.useState(false);
  const sheet = React.useRef<HTMLDivElement>(null);
  const shade = React.useRef<HTMLDivElement>(null);
  const s = React.useRef({ y: 0, v: 0, t: 0, from: 0, on: false, raf: 0, stops: [0], closed: 600, flingV: 0, full: 0 });

  const place = (y: number) => {
    const st = s.current;
    st.y = y;
    const el = sheet.current;
    if (el) {
      const low = st.stops[st.stops.length - 1];
      el.style.willChange = st.raf || st.on ? "transform" : "";
      if (st.full && (st.stops.length > 1 || y < 0)) el.style.height = `${st.full - Math.min(y, low)}px`;
      else if (st.full) el.style.height = heightCss.current ?? "";
      el.style.maxHeight = y < 0 ? "none" : "";
      const shift = y > low ? y - low : 0;
      el.style.transform = `translate3d(0, ${shift}px, 0)`;
    }
    if (shade.current) {
      const top = s.current.stops[s.current.stops.length - 1];
      shade.current.style.opacity = String(Math.max(0, Math.min(1, 1 - (y - top) / Math.max(1, s.current.closed - top))));
    }
  };
  const animate = (to: number, v: number, done?: () => void, w = W) => {
    const st = s.current;
    cancelAnimationFrame(st.raf);
    st.raf = 0;
    if (prefersReducedMotion()) {
      place(to);
      return done?.();
    }
    const y0 = st.y - to;
    const t0 = performance.now();
    const step = (now: number) => {
      const t = (now - t0) / 1000;
      const d = (y0 + (v + w * y0) * t) * Math.exp(-w * t);
      if (Math.abs(d) < 0.5 && t > 0.05) {
        st.raf = 0;
        place(to);
        return done?.();
      }
      place(to + d);
      st.raf = requestAnimationFrame(step);
    };
    st.raf = requestAnimationFrame(step);
  };

  const measure = () => {
    const el = sheet.current;
    if (!el) return;
    const screen = layer?.clientHeight ?? window.innerHeight;
    el.style.height = heightCss.current ?? "";
    el.style.maxHeight = "";
    const full = el.offsetHeight;
    s.current.full = full;
    const room = screen - (parseFloat(getComputedStyle(el).getPropertyValue("--ad-safe-top")) || 0) - 8;
    const heights = detents.map((d) => (d === "fit" ? full : Math.min(full, d * room)));
    s.current.stops = heights.map((h) => Math.max(0, full - h)).sort((a, b) => a - b);
    s.current.closed = full + 32;
    place(s.current.y);
  };

  const rise = (fresh: boolean) => {
    measure();
    const st = s.current;
    if (fresh) place(st.closed);
    animate(st.stops[Math.max(0, st.stops.length - 1 - initialDetent)], 0);
  };
  const riseRef = React.useRef(rise);
  riseRef.current = rise;
  const attach = React.useCallback((el: HTMLDivElement | null) => {
    sheet.current = el;
    if (el) riseRef.current(true);
  }, []);
  React.useEffect(() => {
    let t = 0;
    if (open) {
      if (mounted && sheet.current) rise(false);
      else setMounted(true);
    } else if (mounted) {
      animate(s.current.closed, s.current.flingV, () => setMounted(false), W_CLOSE);
      if (sheet.current?.contains(document.activeElement)) restoreFocus();
      const left = 400 - (performance.now() - tapAt.current);
      setShield(left > 0);
      if (left > 0) t = window.setTimeout(() => setShield(false), left);
    }
    s.current.flingV = 0;
    return () => window.clearTimeout(t);

  }, [open]);
  React.useEffect(() => () => cancelAnimationFrame(s.current.raf), []);

  const begin = (clientY: number) => {
    const st = s.current;
    if (!open) return false;
    cancelAnimationFrame(st.raf);
    st.raf = 0;
    measure();
    Object.assign(st, { from: clientY - st.y, t: performance.now(), v: 0, on: true });
    return true;
  };
  const follow = (clientY: number) => {
    const st = s.current;
    if (!st.on) return;
    const raw = clientY - st.from;
    const top = st.stops[0];
    const y = raw >= top ? raw : top - (1 - 1 / (((top - raw) * 0.55) / 120 + 1)) * 120;
    const now = performance.now();
    st.v = st.v * 0.4 + ((y - st.y) / Math.max(1, now - st.t)) * 1000 * 0.6;
    st.t = now;
    place(y);
  };
  const release = () => {
    const st = s.current;
    if (!st.on) return;
    st.on = false;
    const v = performance.now() - st.t > 90 ? 0 : st.v;
    const lowest = st.stops[st.stops.length - 1];
    const aim = st.y + v * 0.4;
    if (aim > lowest + 72 || (v > 900 && st.y > lowest - 8)) {
      st.flingV = v;
      return setOpen(false);
    }
    let to = st.stops.reduce((a, b) => (Math.abs(b - aim) < Math.abs(a - aim) ? b : a), st.stops[0]);
    if (Math.abs(v) > 500) {
      const here = st.stops.reduce((a, b) => (Math.abs(b - st.y) < Math.abs(a - st.y) ? b : a), st.stops[0]);
      const i = st.stops.indexOf(here);
      const next = st.stops[Math.max(0, Math.min(st.stops.length - 1, i + (v > 0 ? 1 : -1)))];
      if (v > 0 ? next > to : next < to) to = next;
    }
    animate(to, v);
  };
  const grab = {
    onPointerDown: (e: React.PointerEvent) => {
      if (begin(e.clientY)) (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    },
    onPointerMove: (e: React.PointerEvent) => follow(e.clientY),
    onPointerUp: release,
    onPointerCancel: () => {
      if (!s.current.on) return;
      s.current.on = false;
      animate(s.current.stops.reduce((a, b) => (Math.abs(b - s.current.y) < Math.abs(a - s.current.y) ? b : a)), 0);
    },
  };
  const fns = React.useRef({ begin, follow, release });
  fns.current = { begin, follow, release };
  const body = React.useRef<HTMLDivElement | null>(null);
  const bodyRef = React.useCallback((el: HTMLDivElement | null) => {
    const old = body.current as (HTMLDivElement & { _adOff?: () => void }) | null;
    old?._adOff?.();
    body.current = el;
    if (!el) return;
    let start: { x: number; y: number } | null = null;
    let dragging = false;
    let armed = false;
    const onStart = (e: TouchEvent) => {
      start = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null;
      dragging = false;
    };
    const onMove = (e: TouchEvent) => {
      if (!start) return;
      const t = e.touches[0];
      const dy = t.clientY - start.y;
      if (!dragging && el.scrollTop <= 0 && dy > 6 && Math.abs(dy) > Math.abs(t.clientX - start.x)) dragging = fns.current.begin(t.clientY - dy);
      if (!dragging) return;
      e.preventDefault();
      fns.current.follow(t.clientY);
    };
    const onEnd = () => {
      if (dragging) fns.current.release();
      dragging = false;
      start = null;
      arm();
    };
    const arm = () => {
      const top = el.scrollTop <= 0;
      if (top && !armed) el.addEventListener("touchmove", onMove, { passive: false });
      if (!top && armed && !dragging) el.removeEventListener("touchmove", onMove);
      armed = top || (armed && dragging);
    };
    el.addEventListener("touchstart", onStart, { passive: true });
    el.addEventListener("touchend", onEnd);
    el.addEventListener("touchcancel", onEnd);
    el.addEventListener("scroll", arm, { passive: true });
    arm();
    (el as HTMLDivElement & { _adOff?: () => void })._adOff = () => {
      el.removeEventListener("touchstart", onStart);
      el.removeEventListener("touchend", onEnd);
      el.removeEventListener("touchcancel", onEnd);
      el.removeEventListener("scroll", arm);
      el.removeEventListener("touchmove", onMove);
    };
  }, []);

  const tallest = detents.reduce<number>((m, d) => (d === "fit" ? m : Math.max(m, d)), 0);
  const fit = detents.includes("fit");
  const heightCss = React.useRef<string | undefined>(undefined);
  heightCss.current = fit || !tallest ? undefined : `calc((100% - ${SAFE_TOP} - 8px - max(8px, ${SAFE_BOTTOM})) * ${tallest})`;
  return (
    <D.Root open={open} onOpenChange={(o) => setOpen(o)} modal={!layer}>
      {trigger ? <D.Trigger asChild>{trigger}</D.Trigger> : null}
      {mounted ? (
        <D.Portal forceMount container={layer ?? undefined}>
          <div ref={shade} aria-hidden onPointerDown={(e) => void (shadeDown.current = e.timeStamp)} onClick={() => setOpen(false, shadeDown.current)} className={cn("fixed inset-0 z-50 bg-overlay opacity-0", !open && !shield && "pointer-events-none")} />
          <D.Content
            forceMount
            ref={attach}
            onPointerDownCapture={() => (tapAt.current = performance.now())}
            aria-describedby={undefined}
            aria-label={view.title ? undefined : aria["aria-label"]}
            onOpenAutoFocus={(e) => {
              e.preventDefault();
              sheet.current?.focus({ preventScroll: true });
            }}
            onCloseAutoFocus={(e) => e.preventDefault()}
            onInteractOutside={(e) => (layer || early(e.detail.originalEvent.timeStamp)) && e.preventDefault()}
            style={{
              ["--ad-sheet-top" as string]: `calc(${SAFE_TOP} + 8px)`,
              transform: "translate3d(0, 120%, 0)",
              height: heightCss.current,
              maxHeight: `calc(100% - ${SAFE_TOP} - 16px - max(8px, ${SAFE_BOTTOM}, var(--ad-keyboard, 0px)))`,
              bottom: `max(8px, ${SAFE_BOTTOM}, calc(var(--ad-keyboard, 0px) + 8px))`,
            }}
            className={cn(
              "fixed inset-x-2 z-50 mx-auto flex max-w-[520px] flex-col text-ink outline-none",
              !open && "pointer-events-none",
              surface ? "rounded-sheet bg-surface shadow-dialog" : "gap-2",
              className,
            )}
          >
            {surface ? (
              <>
                <div {...grab} className="relative z-10 -mb-[10px] flex h-[34px] shrink-0 cursor-grab touch-none justify-center pt-[14px] active:cursor-grabbing">
                  <span aria-hidden className="h-[5px] w-9 rounded-full bg-fill-strong" />
                </div>
                {view.title ? (
                  <D.Title {...grab} className="shrink-0 cursor-grab touch-none px-pad pb-2 pt-2 text-[17px] font-semibold active:cursor-grabbing">
                    {view.title}
                  </D.Title>
                ) : (
                  <D.Title className="sr-only">{aria["aria-label"]}</D.Title>
                )}
                <div ref={bodyRef} className={cn("min-h-0 flex-1 overflow-y-auto overscroll-contain px-pad", !view.footer && "pb-pad")}>
                  {view.children}
                </div>
                {view.footer ? <div className="grid shrink-0 gap-2 p-pad [&>*]:h-touch [&>*]:w-full [&>*]:text-[15px]">{view.footer}</div> : null}
              </>
            ) : (
              <>
                <D.Title className="sr-only">{view.title ?? aria["aria-label"]}</D.Title>
                {view.children}
              </>
            )}
          </D.Content>
        </D.Portal>
      ) : null}
    </D.Root>
  );
}

export const MobileSheetClose = D.Close;
