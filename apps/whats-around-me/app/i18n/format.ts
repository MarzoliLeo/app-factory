import { daysBetween } from "../models/day-range";
import type { Locale } from "./messages";

// Source dates are calendar days ("2026-11-29"), not instants: format them in UTC so the day never shifts.

function asDate(day: string): Date {
  return new Date(`${day}T00:00:00Z`);
}

// Creating an Intl formatter costs about 0.15 ms of CPU; a page of results needs dozens of them, and the free
// Cloudflare plan allows 10 ms per request. So each formatter is made once per server instance and reused.
const formatters = new Map<string, Intl.DateTimeFormat | Intl.NumberFormat | Intl.ListFormat | Intl.RelativeTimeFormat>();

function reused<T extends Intl.DateTimeFormat | Intl.NumberFormat | Intl.ListFormat | Intl.RelativeTimeFormat>(key: string, create: () => T): T {
  let formatter = formatters.get(key);
  if (!formatter) {
    formatter = create();
    formatters.set(key, formatter);
  }
  return formatter as T;
}

function dateFormat(locale: Locale, options: Intl.DateTimeFormatOptions): Intl.DateTimeFormat {
  return reused(`date:${locale}:${JSON.stringify(options)}`, () => new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" }));
}

/** Parts of a day for the date sign and the day filter: 29 / "nov" / "sab". */
export function dayParts(day: string, locale: Locale) {
  const short = (part: "month" | "weekday") =>
    dateFormat(locale, { [part]: "short" }).format(asDate(day)).replace(".", "");
  return { dayOfMonth: asDate(day).getUTCDate(), monthShort: short("month"), weekdayShort: short("weekday") };
}

/** "29 novembre". */
export function formatDay(day: string, locale: Locale): string {
  return dateFormat(locale, { day: "numeric", month: "long" }).format(asDate(day));
}

/** "29 dicembre 2026" / "December 29, 2026": for what is read years later. */
export function formatFullDay(day: string, locale: Locale): string {
  return dateFormat(locale, { day: "numeric", month: "long", year: "numeric" }).format(asDate(day));
}

/** "dicembre 2026". */
export function formatMonth(day: string, locale: Locale): string {
  return dateFormat(locale, { month: "long", year: "numeric" }).format(asDate(day));
}

/** "4,6" / "4.6"; "5" when there is nothing after the point. */
export function formatStars(stars: number, locale: Locale): string {
  return reused(`stars:${locale}`, () => new Intl.NumberFormat(locale, { maximumFractionDigits: 1 })).format(stars);
}

/** "57%", without decimals. */
export function formatPercent(part: number, locale: Locale): string {
  return reused(`percent:${locale}`, () => new Intl.NumberFormat(locale, { style: "percent" })).format(part);
}

/** "sabato 12 dicembre" / "Saturday, December 12". */
export function formatWeekdayDay(day: string, locale: Locale): string {
  return dateFormat(locale, { weekday: "long", day: "numeric", month: "long" }).format(asDate(day));
}

/** "domani", "tra 16 giorni": how far a day is from the visitor's today. */
export function formatDaysAway(day: string, today: string, locale: Locale): string {
  const days = daysBetween(today, day);
  return reused(`away:${locale}`, () => new Intl.RelativeTimeFormat(locale, { numeric: "auto" })).format(days, "day");
}

/** "12 dic", "12–14 dic", "30 dic – 2 gen". */
export function formatDayRange(from: string, to: string, locale: Locale): string {
  const format = dateFormat(locale, { day: "numeric", month: "short" });
  return from === to ? format.format(asDate(from)) : format.formatRange(asDate(from), asDate(to));
}

/** "18:00". */
export function formatHour(hour: number): string {
  return `${String(hour).padStart(2, "0")}:00`;
}

/** "850 m", "4,2 km", "27 km". */
export function formatKm(km: number, locale: Locale): string {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  const digits = km < 10 ? 1 : 0;
  return `${reused(`km:${locale}:${digits}`, () => new Intl.NumberFormat(locale, { maximumFractionDigits: digits })).format(km)} km`;
}

/** "22 min", "1 h", "1 h 05". */
export function formatMinutes(minutes: number): string {
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const rest = minutes % 60;
  return rest === 0 ? `${hours} h` : `${hours} h ${String(rest).padStart(2, "0")}`;
}

/** "in famiglia, con gli amici o in coppia". */
export function formatAlternatives(items: string[], locale: Locale): string {
  return reused(`or:${locale}`, () => new Intl.ListFormat(locale, { style: "long", type: "disjunction" })).format(items);
}

/** "durata, orari e luogo esatto". */
export function formatList(items: string[], locale: Locale): string {
  return reused(`and:${locale}`, () => new Intl.ListFormat(locale, { style: "long", type: "conjunction" })).format(items);
}
