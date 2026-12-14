import { addDays } from "./day-range";
import { dayIn, momentAt } from "./time-zone";

/**
 * Reminder emails go out at this hour of each person's own clock (their time zone, saved with the reminder).
 * The Cron Trigger in wrangler.json runs every hour, so 07:00 arrives on the hour in every zone.
 */
export const REMINDER_HOUR = 7;

/** The day of the next 07:00 in the zone: today before 07:00, otherwise tomorrow. */
export function nextSendDay(now: Date, timeZone: string): string {
  const today = dayIn(now, timeZone);
  return now < reminderMoment(today, timeZone) ? today : addDays(today, 1);
}

/** The moment the email for that send day goes out: 07:00 there (06:00 UTC in Rome in winter, 05:00 in summer). */
export function reminderMoment(sendDay: string, timeZone: string): Date {
  return momentAt(sendDay, REMINDER_HOUR, timeZone);
}

/**
 * When the reminder email for an event goes out: the morning before it, or the next run if that morning has
 * already gone (then it arrives the morning of the event). Null when no run comes before the event ends.
 */
export function reminderDay(eventDay: string, firstSendDay: string): string | null {
  const dayBefore = addDays(eventDay, -1);
  const sendOn = dayBefore > firstSendDay ? dayBefore : firstSendDay;
  return sendOn <= eventDay ? sendOn : null;
}
