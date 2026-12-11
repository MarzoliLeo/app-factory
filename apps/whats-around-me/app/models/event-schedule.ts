import type { DayRange } from "./day-range";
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

/** Only the listed days inside the range: a years-long exhibition can list thousands of days. */
export function daysWithin(event: EventSchedule, range: DayRange): string[] {
  return event.days.filter((day) => day >= range.from && day <= range.to);
}
