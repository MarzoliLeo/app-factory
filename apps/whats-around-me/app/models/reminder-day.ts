import { addDays } from "./day-range";

/** Reminder emails go out once a day at this hour (UTC): the Cron Trigger in wrangler.json. */
export const REMINDER_HOUR_UTC = 6;

/** The day of the next run that can still send an email: today before 06:00 UTC, otherwise tomorrow. */
export function nextSendDay(now: Date): string {
  const today = now.toISOString().slice(0, 10);
  return now.getUTCHours() < REMINDER_HOUR_UTC ? today : addDays(today, 1);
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
