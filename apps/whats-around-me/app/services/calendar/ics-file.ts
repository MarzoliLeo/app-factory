import { addDays } from "../../models/day-range";
import type { CalendarEntry } from "../../models/calendar-entry";
import type { ReminderTime } from "../../models/reminder-time";

/**
 * The entry as an iCalendar file (RFC 5545): the format iPhone, Mac, Outlook and Google Calendar all open.
 * On iPhone, opening it shows "Add to Calendar". It carries its own alert, at the time the person chose, unless it is too late for any (null).
 */
export function icsFile(entry: CalendarEntry, alert: ReminderTime | null, now: Date = new Date()): string {
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//What's around me?//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${escape(entry.uid)}`,
    `DTSTAMP:${now.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")}`,
    `DTSTART;VALUE=DATE:${compact(entry.day)}`,
    `DTEND;VALUE=DATE:${compact(addDays(entry.day, 1))}`,
    `SUMMARY:${escape(entry.title)}`,
    entry.location && `LOCATION:${escape(entry.location)}`,
    entry.notes && `DESCRIPTION:${escape(entry.notes)}`,
    ...(alert ? ["BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${escape(entry.title)}`, `TRIGGER:${trigger(alert)}`, "END:VALARM"] : []),
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.filter(Boolean).map((line) => fold(line as string)).join("\r\n") + "\r\n";
}

/** Hours from the midnight an all-day event starts at: 18:00 the day before is -PT6H, 8:00 on the day is PT8H. */
function trigger({ daysBefore, hour }: ReminderTime): string {
  const hours = hour - daysBefore * 24;
  return `${hours < 0 ? "-" : ""}PT${Math.abs(hours)}H`;
}

function compact(day: string): string {
  return day.replaceAll("-", "");
}

/** Commas, semicolons, backslashes and new lines have a meaning in the format: they are escaped. */
function escape(value: string): string {
  return value.replace(/[\\;,]/g, (char) => `\\${char}`).replace(/\r?\n/g, "\\n");
}

/** Lines longer than 75 bytes continue on the next line, which starts with a space (never splitting a letter). */
function fold(line: string): string {
  const encoder = new TextEncoder();
  const parts: string[] = [];
  let current = "";
  for (const char of line) {
    if (encoder.encode(current + char).length > 74) {
      parts.push(current);
      current = "";
    }
    current += char;
  }
  parts.push(current);
  return parts.join("\r\n ");
}
