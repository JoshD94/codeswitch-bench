import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

const merge = extendTailwindMerge({
  extend: {
    theme: {
      radius: ["control", "item", "card", "sheet", "small"],
      text: ["small", "body", "title", "heading", "number"],
      spacing: ["control", "item", "row", "touch", "pad", "nest", "gap", "bubble", "bubble-sm"],
      shadow: ["card", "raised", "dialog", "sel", "thumb"],
      ease: ["ad", "ad-page"],
      animate: ["ad-pulse"],
    },
    classGroups: { transition: ["ad-press"] },
  },
});

export function cn(...inputs: ClassValue[]) {
  return merge(clsx(inputs));
}

export const skeletonFill = (onFill?: boolean) => cn("animate-ad-pulse", onFill ? "bg-fill-strong" : "bg-fill dark:bg-fill-strong");

export const skeletonText = (onFill?: boolean) => cn("ad-skel", onFill ? "after:bg-fill-strong" : "after:bg-fill dark:after:bg-fill-strong");

export const fieldChipClass =
  "inline-flex h-[calc(var(--ad-control-h)-var(--ad-nest)*2)] items-center gap-1 rounded-item bg-surface pl-bubble-sm pr-1 text-body text-ink shadow-sel";

export const LOCALE = "id-ID";

export function formatNumber(n: number, options?: Intl.NumberFormatOptions) {
  return n.toLocaleString(LOCALE, options);
}

export function formatRp(n: number) {
  return `Rp\u00a0${formatNumber(Math.round(n))}`;
}

export interface CompactOptions {

  space?: "nbsp" | " ";

  digits?: "auto" | 1;
}

export function formatCompact(n: number, { space = "nbsp", digits = "auto" }: CompactOptions = {}) {
  const gap = space === "nbsp" ? "\u00a0" : " ";
  const f = (v: number, unit: string) =>
    `${digits === 1 ? formatNumber(Math.round(v * 10) / 10) : formatNumber(v, { maximumFractionDigits: Math.abs(v) < 100 ? 1 : 0 })}${gap}${unit}`;
  const a = Math.abs(n);
  if (a >= 1e9) return f(n / 1e9, "M");
  if (a >= 1e6) return f(n / 1e6, "jt");
  if (a >= 1e4) return f(n / 1e3, "rb");
  return digits === 1 ? formatNumber(n) : formatNumber(Math.round(n));
}

export const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const MONTHS_LONG = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

export const WEEKDAYS_1 = ["M", "T", "W", "T", "F", "S", "S"];
export const WEEKDAYS_2 = ["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"];
export const WEEKDAYS_3 = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate());

export const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

export const startOfWeek = (d: Date) => addDays(d, -((d.getDay() + 6) % 7));
export const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

export const dayDiff = (a: Date, b: Date) => Math.round((startOfDay(a).getTime() - startOfDay(b).getTime()) / 864e5);

export function monthGrid(view: Date, weeks: number | "fit" = 6) {
  const first = new Date(view.getFullYear(), view.getMonth(), 1);
  const lead = (first.getDay() + 6) % 7;
  const n = weeks === "fit" ? Math.ceil((lead + new Date(view.getFullYear(), view.getMonth() + 1, 0).getDate()) / 7) : weeks;
  return Array.from({ length: n * 7 }, (_, i) => addDays(first, i - lead));
}

export function formatDate(d: Date) {
  return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

export function formatSmartDate(d: Date, now = new Date()) {
  const diff = dayDiff(d, now);
  if (diff === 0) return "Today";
  if (diff === -1) return "Yesterday";
  if (diff === 1) return "Tomorrow";
  return formatDate(d);
}

export const SAFE_TOP = "var(--ad-safe-top, env(safe-area-inset-top, 0px))";
export const SAFE_BOTTOM = "var(--ad-safe-bottom, env(safe-area-inset-bottom, 0px))";

export const prefersReducedMotion = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
