// When a person wants to be reminded of a saved event: the day before or the day itself, at an hour they choose.

import { addDays, daysBetween } from "./day-range";
import { dayIn, hourIn, momentAt } from "./time-zone";

/** Whole hours: the Cron Trigger that sends the emails runs every hour, on the hour (wrangler.json). */
export interface ReminderTime {
  daysBefore: 0 | 1;
  /** 0-23, on the person's own clock. */
  hour: number;
}

/** A day (YYYY-MM-DD) and an hour on the person's own clock. */
export interface LocalHour {
  day: string;
  hour: number;
}

export const HOURS: readonly number[] = Array.from({ length: 24 }, (_, hour) => hour);

/** Tried in this order until one is still to come: a starting point that the person changes as they like. */
const SUGGESTED: readonly ReminderTime[] = [
  { daysBefore: 1, hour: 18 },
  { daysBefore: 0, hour: 8 },
];

export function localHour(now: Date, timeZone: string): LocalHour {
  return { day: dayIn(now, timeZone), hour: hourIn(now, timeZone) };
}

export function reminderDay(eventDay: string, { daysBefore }: ReminderTime): string {
  return addDays(eventDay, -daysBefore);
}

export function isStillToCome(eventDay: string, time: ReminderTime, now: LocalHour): boolean {
  const day = reminderDay(eventDay, time);
  return day > now.day || (day === now.day && time.hour > now.hour);
}

/** The time to start from, or null when no hour is left before the event's day ends. */
export function suggestedTime(eventDay: string, now: LocalHour): ReminderTime | null {
  const nextHour: ReminderTime = { daysBefore: 0, hour: now.hour + 1 };
  return [...SUGGESTED, ...(nextHour.hour < 24 ? [nextHour] : [])].find((time) => isStillToCome(eventDay, time, now)) ?? null;
}

/** The moment the reminder goes out: that hour in the zone (18:00 in Rome is 17:00 UTC in winter, 16:00 in summer). */
export function reminderMoment(eventDay: string, time: ReminderTime, timeZone: string): Date {
  return momentAt(reminderDay(eventDay, time), time.hour, timeZone);
}

/** The other way round, from the moment kept in the database. */
export function reminderTimeAt(sendAt: Date, eventDay: string, timeZone: string): ReminderTime {
  return { daysBefore: daysBetween(dayIn(sendAt, timeZone), eventDay) > 0 ? 1 : 0, hour: hourIn(sendAt, timeZone) };
}

/** Reads "daysBefore" and "hour" from a form or an address. Null when they are missing or make no sense. */
export function readReminderTime(values: Pick<URLSearchParams, "get"> | FormData): ReminderTime | null {
  const daysBefore = values.get("daysBefore");
  const hour = values.get("hour");
  if (typeof hour !== "string" || !/^\d{1,2}$/.test(hour) || Number(hour) > 23) return null;
  if (daysBefore !== "0" && daysBefore !== "1") return null;
  return { daysBefore: daysBefore === "1" ? 1 : 0, hour: Number(hour) };
}

export function writeReminderTime({ daysBefore, hour }: ReminderTime): { daysBefore: string; hour: string } {
  return { daysBefore: String(daysBefore), hour: String(hour) };
}
