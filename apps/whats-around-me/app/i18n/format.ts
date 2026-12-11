import type { Locale } from "./messages";

// Source dates are calendar days ("2026-11-29"), not instants: format them in UTC so the day never shifts.

function asDate(day: string): Date {
  return new Date(`${day}T00:00:00Z`);
}

/** Parts of a day for the date sign and the day filter: 29 / "nov" / "sab". */
export function dayParts(day: string, locale: Locale) {
  const short = (part: "month" | "weekday") =>
    new Intl.DateTimeFormat(locale, { [part]: "short", timeZone: "UTC" }).format(asDate(day)).replace(".", "");
  return { dayOfMonth: asDate(day).getUTCDate(), monthShort: short("month"), weekdayShort: short("weekday") };
}

/** "29 novembre". */
export function formatDay(day: string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", timeZone: "UTC" }).format(asDate(day));
}

/** "sabato 12 dicembre" / "Saturday, December 12". */
export function formatWeekdayDay(day: string, locale: Locale): string {
  return new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" }).format(asDate(day));
}

/** "12 dic", "12–14 dic", "30 dic – 2 gen". */
export function formatDayRange(from: string, to: string, locale: Locale): string {
  const format = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "UTC" });
  return from === to ? format.format(asDate(from)) : format.formatRange(asDate(from), asDate(to));
}

/** "850 m", "4,2 km", "27 km". */
export function formatKm(km: number, locale: Locale): string {
  if (km < 1) return `${Math.round(km * 1000)} m`;
  return `${new Intl.NumberFormat(locale, { maximumFractionDigits: km < 10 ? 1 : 0 }).format(km)} km`;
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
  return new Intl.ListFormat(locale, { style: "long", type: "disjunction" }).format(items);
}
