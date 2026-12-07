import type { Lang } from "./i18n";

const locale = (lang: Lang) => (lang === "gu" ? "gu-IN" : "en-IN");

export const pick = (lang: Lang, en: string, gu: string | null) => (lang === "gu" && gu ? gu : en);

// Owner's text if there is any (Gujarati falls back to English), otherwise the built-in wording.
export const ownText = (lang: Lang, en: string | null | undefined, gu: string | null | undefined, fallback = "") =>
  pick(lang, en ?? "", gu ?? null) || fallback;

export function formatPrice(lang: Lang, rupees: number): string {
  return new Intl.NumberFormat(locale(lang), { style: "currency", currency: "INR", maximumFractionDigits: 0 })
    .format(rupees);
}

export function formatTime(lang: Lang, clock: string): string {
  return new Intl.DateTimeFormat(locale(lang), { hour: "numeric", minute: "2-digit", hour12: true, timeZone: "UTC" })
    .format(new Date(`2000-01-01T${clock}:00Z`));
}

// 0 = Sunday. 2 January 2000 was a Sunday.
export function weekdayName(lang: Lang, weekday: number): string {
  return new Intl.DateTimeFormat(locale(lang), { weekday: "long", timeZone: "UTC" })
    .format(new Date(Date.UTC(2000, 0, 2 + weekday)));
}

export function formatDate(lang: Lang, date: string): string {
  return new Intl.DateTimeFormat(locale(lang), { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })
    .format(new Date(`${date}T00:00:00Z`));
}

export function formatDateTime(lang: Lang, instant: string): string {
  return new Intl.DateTimeFormat(locale(lang), {
    weekday: "short", day: "numeric", month: "short", hour: "numeric", minute: "2-digit",
    hour12: true, timeZone: "Asia/Kolkata",
  }).format(new Date(instant));
}

export function weekdayShort(lang: Lang, weekday: number): string {
  return new Intl.DateTimeFormat(locale(lang), { weekday: "short", timeZone: "UTC" })
    .format(new Date(Date.UTC(2000, 0, 2 + weekday)));
}

export function monthShort(lang: Lang, date: string): string {
  return new Intl.DateTimeFormat(locale(lang), { month: "short", timeZone: "UTC" })
    .format(new Date(`${date}T00:00:00Z`));
}

export const weekdayOf = (date: string): number => new Date(`${date}T00:00:00Z`).getUTCDay();

export function dayPart(clock: string): "morning" | "afternoon" | "evening" {
  if (clock < "12:00") return "morning";
  return clock < "17:00" ? "afternoon" : "evening";
}

export function todayInSalon(now = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(now);
}

export function addDays(date: string, days: number): string {
  const day = new Date(`${date}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + days);
  return day.toISOString().slice(0, 10);
}

export function groupByCategory<T extends { categoryEn: string }>(items: T[]): [string, T[]][] {
  const groups = new Map<string, T[]>();
  for (const item of items) groups.set(item.categoryEn, [...(groups.get(item.categoryEn) ?? []), item]);
  return [...groups];
}
