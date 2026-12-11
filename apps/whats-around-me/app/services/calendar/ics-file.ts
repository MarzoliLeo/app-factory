import { addDays } from "../../models/day-range";
import type { CalendarEntry } from "../../models/calendar-entry";

/**
 * The entry as an iCalendar file (RFC 5545): the format iPhone, Mac, Outlook and Google Calendar all open.
 * On iPhone, opening it shows "Add to Calendar". It carries its own alert at 9:00 the day before.
 */
export function icsFile(entry: CalendarEntry, now: Date = new Date()): string {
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
    "BEGIN:VALARM",
    "ACTION:DISPLAY",
    `DESCRIPTION:${escape(entry.title)}`,
    // An all-day event starts at midnight: 15 hours earlier is 9:00 the day before.
    "TRIGGER:-PT15H",
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
  ];
  return lines.filter(Boolean).map((line) => fold(line as string)).join("\r\n") + "\r\n";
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
