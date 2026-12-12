import { TZDate } from "@date-fns/tz";

/** A calendar date with no time zone attached. */
export type LocalDate = { year: number; month: number; day: number }; // month 1–12

const DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

export function parseLocalDate(s: string): LocalDate | null {
  const m = DATE_RE.exec(s);
  if (!m) return null;
  const d = { year: +m[1], month: +m[2], day: +m[3] };
  const check = new Date(Date.UTC(d.year, d.month - 1, d.day));
  if (check.getUTCMonth() !== d.month - 1 || check.getUTCDate() !== d.day) return null;
  return d;
}

export function formatLocalDate(d: LocalDate): string {
  return `${d.year}-${String(d.month).padStart(2, "0")}-${String(d.day).padStart(2, "0")}`;
}

/** Pure calendar math (no time zone): add n days. */
export function addDays(d: LocalDate, n: number): LocalDate {
  const t = new Date(Date.UTC(d.year, d.month - 1, d.day + n));
  return { year: t.getUTCFullYear(), month: t.getUTCMonth() + 1, day: t.getUTCDate() };
}

/** 0 = Sunday … 6 = Saturday. */
export function weekdayOf(d: LocalDate): number {
  return new Date(Date.UTC(d.year, d.month - 1, d.day)).getUTCDay();
}

export function compareLocalDates(a: LocalDate, b: LocalDate): number {
  return formatLocalDate(a).localeCompare(formatLocalDate(b));
}

export function daysBetween(a: LocalDate, b: LocalDate): number {
  return Math.round(
    (Date.UTC(b.year, b.month - 1, b.day) - Date.UTC(a.year, a.month - 1, a.day)) / 86_400_000,
  );
}

/** The calendar date of an instant in the given IANA zone. */
export function localDateOf(instant: Date, timeZone: string): LocalDate {
  const z = new TZDate(instant.getTime(), timeZone);
  return { year: z.getFullYear(), month: z.getMonth() + 1, day: z.getDate() };
}

/** Minutes from local midnight of an instant in the given zone. */
export function localMinuteOf(instant: Date, timeZone: string): number {
  const z = new TZDate(instant.getTime(), timeZone);
  return z.getHours() * 60 + z.getMinutes();
}

/**
 * Convert a wall-clock time (date + minutes from midnight) in `timeZone` to a UTC instant.
 * Returns null when that wall-clock time does not exist (DST spring-forward gap).
 */
export function zonedTimeToUtc(d: LocalDate, minute: number, timeZone: string): Date | null {
  const h = Math.floor(minute / 60);
  const m = minute % 60;
  const z = new TZDate(d.year, d.month - 1, d.day, h, m, 0, timeZone);
  if (z.getHours() !== h || z.getMinutes() !== m || z.getDate() !== d.day) return null;
  return new Date(z.getTime());
}

export function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}
