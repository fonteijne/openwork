/** English formatting for dates, durations, tokens and money (V3-2). The words are in copy (`copy.time`). */

import { copy } from "~/copy";

/** The app speaks English (V3-2): dates as "Tue 15 Dec", times as "14:04", numbers as "1,840". */
export const LOCALE = "en-GB";
const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/** Intl formatters are costly to build: each one is made on first use, then reused. */
function once<T>(build: () => T): () => T {
  let value: T | undefined;
  return () => (value ??= build());
}

const relative = once(() => new Intl.RelativeTimeFormat(LOCALE, { numeric: "auto" }));
const shortDate = once(() => new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "short" }));
const shortDateYear = once(() => new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "short", year: "numeric" }));
const dateTime = once(() => new Intl.DateTimeFormat(LOCALE, { weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }));
const timeOnly = once(() => new Intl.DateTimeFormat(LOCALE, { hour: "2-digit", minute: "2-digit" }));
const integer = once(() => new Intl.NumberFormat(LOCALE));
const compact = once(() => new Intl.NumberFormat(LOCALE, { notation: "compact", maximumFractionDigits: 1 }));
const money = new Map<string, Intl.NumberFormat>();

/** Local midnight of the day a moment falls on. */
export function startOfDay(timestamp: number): number {
  const date = new Date(timestamp);
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}

/** Lower-case without accents, so "financien" finds "Financiën" (every search box folds with it). */
export function fold(text: string): string {
  return text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "");
}

/** "just now", "5 minutes ago", "yesterday", "12 Oct". */
export function relativeTime(timestamp: number, now = Date.now()): string {
  const diff = timestamp - now;
  const abs = Math.abs(diff);
  if (abs < 45_000) return copy.time.justNow;
  if (abs < HOUR) return relative().format(Math.round(diff / MINUTE), "minute");
  if (abs < 6 * HOUR || startOfDay(timestamp) === startOfDay(now)) return relative().format(Math.round(diff / HOUR), "hour");
  const days = Math.round((startOfDay(timestamp) - startOfDay(now)) / DAY);
  if (Math.abs(days) < 7) return relative().format(days, "day");
  const sameYear = new Date(timestamp).getFullYear() === new Date(now).getFullYear();
  return (sameYear ? shortDate() : shortDateYear()).format(timestamp);
}

/** "Tue 28 Oct 09:00" */
export function formatDateTime(timestamp: number): string {
  return dateTime().format(timestamp).replace(",", "");
}

/** "today 09:00", "tomorrow 14:30", otherwise the full date and time. */
export function formatWhen(timestamp: number, now = Date.now()): string {
  const days = Math.round((startOfDay(timestamp) - startOfDay(now)) / DAY);
  const time = timeOnly().format(timestamp);
  if (days === 0) return copy.time.today(time);
  if (days === 1) return copy.time.tomorrow(time);
  if (days === -1) return copy.time.yesterday(time);
  return formatDateTime(timestamp);
}

export function formatTime(timestamp: number): string {
  return timeOnly().format(timestamp);
}

/** "8s", "1m 19s", "2h 5m". */
export function formatDuration(ms: number): string {
  const seconds = Math.max(0, Math.round(ms / 1000));
  if (seconds < 60) return copy.time.seconds(seconds);
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return copy.time.minutes(minutes, seconds % 60);
  return copy.time.hours(Math.floor(minutes / 60), minutes % 60);
}

/** "12.3K" for big counts, exact below 10,000. */
export function formatTokens(value: number): string {
  return value < 10_000 ? integer().format(value) : compact().format(value);
}

export function formatMoney(value: number, currency: string): string {
  const digits = value < 10 ? 2 : 0;
  const key = `${currency}:${digits}`;
  let formatter = money.get(key);
  if (!formatter) {
    formatter = new Intl.NumberFormat(LOCALE, { style: "currency", currency, maximumFractionDigits: digits });
    money.set(key, formatter);
  }
  return formatter.format(value);
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toLocaleString(LOCALE, { maximumFractionDigits: 1 })} KB`;
  return `${(bytes / (1024 * 1024)).toLocaleString(LOCALE, { maximumFractionDigits: 1 })} MB`;
}
