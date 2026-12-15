import type { Event } from "./event";

/** An event in the user's saved list. */
export interface SavedEvent {
  event: Event;
  /** The day the user plans to go, YYYY-MM-DD: on the date sign, in the calendar and in the reminder. */
  day: string;
  /** True while an email reminder is waiting to be sent. */
  reminder: boolean;
}

/** A saved event as its owner's Saved page shows it. */
export interface ListedSavedEvent extends SavedEvent {
  /** Address of its calendar file, signed for its owner (services/calendar/calendar-links.ts). */
  calendarUrl: string;
}
