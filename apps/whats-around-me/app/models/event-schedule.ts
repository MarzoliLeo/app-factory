import { addDays, type DayRange } from "./day-range";
import type { Event } from "./event";

/** The part of an event that says when it is on. */
export type EventSchedule = Pick<Event, "firstDay" | "lastDay" | "days">;

/**
 * True when the event is on that day.
 * Events with a list of days (e.g. "every Sunday") are on only those days;
 * continuous events (an exhibition) are on every day from first to last.
 */
export function isOnDay(event: EventSchedule, day: string): boolean {
  if (event.days.length > 0) return event.days.includes(day);
  return event.firstDay <= day && day <= event.lastDay;
}

/** The first day the event is on inside the range, or null if it is not on at all. */
export function firstDayWithin(event: EventSchedule, range: DayRange): string | null {
  if (event.days.length > 0) {
    return event.days.find((day) => day >= range.from && day <= range.to) ?? null;
  }
  if (event.lastDay < range.from || event.firstDay > range.to) return null;
  return event.firstDay > range.from ? event.firstDay : range.from;
}

/**
 * True for an event already running before the range starts and on every day since (a Christmas market, an exhibition).
 * Its "first day in the range" says nothing, so the list shows it apart, with its last day.
 * Sources list such events either as a span (no days) or day by day, sometimes with closing days: all count.
 * A weekly or weekend-only event does not.
 */
export function startedBefore(event: EventSchedule, range: DayRange): boolean {
  if (event.firstDay >= range.from) return false;
  if (event.days.length === 0) return true;
  const end = event.lastDay < range.to ? event.lastDay : range.to;
  let total = 0;
  let open = 0;
  for (let day = range.from; day <= end; day = addDays(day, 1)) {
    total++;
    if (event.days.includes(day)) open++;
  }
  return open >= total * MOSTLY_OPEN;
}

/** Share of days an event must be on to count as running: an exhibition closed on Mondays still does (6 of 7). */
const MOSTLY_OPEN = 0.7;

/** Only the listed days inside the range: a years-long exhibition can list thousands of days. */
export function daysWithin(event: EventSchedule, range: DayRange): string[] {
  return event.days.filter((day) => day >= range.from && day <= range.to);
}
