import { addDays } from "./day-range";
import type { SavedEvent } from "./saved-event";

/** What goes into a calendar, whichever calendar it is: an all-day entry on the day the user plans to go. */
export interface CalendarEntry {
  /** Stable id, so adding the same event twice updates it instead of duplicating it. */
  uid: string;
  title: string;
  /** YYYY-MM-DD. */
  day: string;
  location: string;
  /** Opening hours and the event's own page. */
  notes: string;
}

/** Sources rarely give a precise start time, so the entry covers the whole day and the hours go in the notes. */
export function calendarEntry({ event, day }: SavedEvent): CalendarEntry {
  return {
    uid: `${event.id}@whats-around-me`,
    title: event.title,
    day,
    location: [event.venueName, event.address].filter(Boolean).join(", "),
    notes: [event.openingHours, event.source.url].filter(Boolean).join("\n"),
  };
}

/** Outlook on the web (personal accounts): opens a new event already filled in. */
export function outlookLink(entry: CalendarEntry): string {
  const params = new URLSearchParams({
    path: "/calendar/action/compose",
    rru: "addevent",
    subject: entry.title,
    startdt: entry.day,
    enddt: addDays(entry.day, 1),
    allday: "true",
    location: entry.location,
    body: entry.notes,
  });
  return `https://outlook.live.com/calendar/0/action/compose?${params}`;
}
