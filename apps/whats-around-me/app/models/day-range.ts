/** A span of calendar days, both ends included, written as YYYY-MM-DD. */
export interface DayRange {
  from: string;
  to: string;
}

/** Without dates chosen, the search covers today and the next two months. */
export const DEFAULT_WINDOW_DAYS = 60;
/** The longest span someone can ask for. */
export const MAX_RANGE_DAYS = 365;

const DAY_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const DAY_MS = 24 * 60 * 60 * 1000;

/** True for a real calendar day in YYYY-MM-DD form ("2026-02-30" is not). */
export function isDay(value: unknown): value is string {
  if (typeof value !== "string" || !DAY_PATTERN.test(value)) return false;
  return new Date(`${value}T00:00:00Z`).toISOString().startsWith(value);
}

/** The calendar day of a moment, in the local time of where the code runs (UTC on the server). */
export function dayOf(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${date.getFullYear()}-${month}-${day}`;
}

export function addDays(day: string, days: number): string {
  return new Date(Date.parse(`${day}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

/** Every day of the range, in order. */
export function daysOf(range: DayRange): string[] {
  const days: string[] = [];
  for (let day = range.from; day <= range.to; day = addDays(day, 1)) days.push(day);
  return days;
}

export function defaultRange(today: string): DayRange {
  return { from: today, to: addDays(today, DEFAULT_WINDOW_DAYS) };
}

/**
 * Turns what came from the URL into a safe range: past days become today, a missing or earlier end
 * becomes the default window, and the span never exceeds MAX_RANGE_DAYS.
 */
export function normaliseRange(from: unknown, to: unknown, today: string): DayRange {
  const start = isDay(from) && from > today ? from : today;
  const end = isDay(to) && to >= start ? to : addDays(start, DEFAULT_WINDOW_DAYS);
  const latest = addDays(start, MAX_RANGE_DAYS);
  return { from: start, to: end > latest ? latest : end };
}
