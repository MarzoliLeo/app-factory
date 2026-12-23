/**
 * Calendar days and clock times in a given time zone ("Europe/Rome", "America/New_York": IANA names).
 * The server runs in UTC; these functions turn a moment into what the visitor's own clock shows, and back.
 * Intl.DateTimeFormat knows every zone and its daylight saving dates, so nothing here is hard-coded.
 */

/** The reason the error page receives when the visitor's zone is missing (root.tsx shows its own message for it). */
export const TIME_ZONE_UNKNOWN = "timeZoneUnknown";

const formatters = new Map<string, Intl.DateTimeFormat>();

/** One formatter per zone, reused: building one costs far more than using it. */
function clockIn(timeZone: string): Intl.DateTimeFormat {
  let formatter = formatters.get(timeZone);
  if (!formatter) {
    formatter = new Intl.DateTimeFormat("en-US", {
      timeZone,
      hourCycle: "h23",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
    });
    formatters.set(timeZone, formatter);
  }
  return formatter;
}

/** True for a time zone name this runtime knows ("Europe/Zurich" yes, "Mars/Base" no). */
export function isTimeZone(value: unknown): value is string {
  if (typeof value !== "string" || value === "") return false;
  try {
    clockIn(value);
    return true;
  } catch {
    return false; // RangeError: unknown time zone
  }
}

/** What a clock in the zone shows at that moment, as numbers. */
function wallClock(moment: Date, timeZone: string) {
  const parts = Object.fromEntries(clockIn(timeZone).formatToParts(moment).map((part) => [part.type, part.value]));
  return {
    year: Number(parts.year),
    month: Number(parts.month),
    day: Number(parts.day),
    hour: Number(parts.hour),
    minute: Number(parts.minute),
    second: Number(parts.second),
  };
}

/** The calendar day, YYYY-MM-DD, that a person in the zone sees at that moment. */
export function dayIn(moment: Date, timeZone: string): string {
  const { year, month, day } = wallClock(moment, timeZone);
  return `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

/** The hour, 0-23, that a clock in the zone shows at that moment. */
export function hourIn(moment: Date, timeZone: string): number {
  return wallClock(moment, timeZone).hour;
}

/** How far the zone's clock is ahead of UTC at that moment, in milliseconds (Rome: +1 h in winter, +2 h in summer). */
function offsetAt(moment: Date, timeZone: string): number {
  const clock = wallClock(moment, timeZone);
  const asUtc = Date.UTC(clock.year, clock.month - 1, clock.day, clock.hour, clock.minute, clock.second);
  return asUtc - Math.floor(moment.getTime() / 1000) * 1000;
}

/**
 * The moment when the zone's clock shows `hour`:00 on `day`. Example: 07:00 on 2026-12-14 in Rome is 06:00 UTC,
 * in July it is 05:00 UTC. The offset is read twice because it can change between the guess and the answer
 * (the night the clocks move).
 */
export function momentAt(day: string, hour: number, timeZone: string): Date {
  const asUtc = Date.parse(`${day}T${String(hour).padStart(2, "0")}:00:00Z`);
  const guess = asUtc - offsetAt(new Date(asUtc), timeZone);
  return new Date(asUtc - offsetAt(new Date(guess), timeZone));
}
