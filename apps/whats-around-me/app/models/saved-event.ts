import type { Event } from "./event";
import type { EventReview } from "./event-review";
import type { ReminderTime } from "./reminder-time";

/** An event in the user's saved list. */
export interface SavedEvent {
  event: Event;
  /** The day the user plans to go, YYYY-MM-DD: on the date sign, in the calendar and in the reminder. */
  day: string;
  /** When its email reminder goes out, or null when none is waiting to be sent. */
  reminder: ReminderTime | null;
}

/** A saved event as its owner's Saved page shows it. */
export interface ListedSavedEvent extends SavedEvent {
  /** Address of its calendar file, signed for its owner (services/calendar/calendar-links.ts). */
  calendarUrl: string;
  /** Their review of it, once written. */
  review: EventReview | null;
}
