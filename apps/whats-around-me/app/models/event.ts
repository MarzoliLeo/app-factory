// What an event is for this app, independent of where it comes from.
// Every source is translated into this shape. UI labels for these values live in app/i18n.

import type { Coordinates } from "./location";

export type EventCategory =
  | "music"
  | "theatre"
  | "film"
  | "art"
  | "fair"
  | "food-festival"
  | "celebration"
  | "sport"
  | "family"
  | "other";

/** Who the event suits best: from the source when it says so, otherwise estimated from the category. */
export type SuggestedCompany = "solo" | "couple" | "friends" | "family" | "large-group" | "everyone";

export interface EventSource {
  /** Machine name of the provider, e.g. "ticketmaster". */
  provider: string;
  /** The event's own page at the source. */
  url: string;
  /** Credit line required by the source's licence, if any. */
  attribution: string | null;
}

export interface Event extends Coordinates {
  /** "<provider>:<id at the provider>", stable across imports. */
  id: string;
  title: string;
  /** Short excerpt of the source's own text, never rewritten by us. */
  description: string | null;
  category: EventCategory;
  /** First day, YYYY-MM-DD, local to the venue. */
  firstDay: string;
  /** Last day, YYYY-MM-DD; equal to firstDay for one-day events. */
  lastDay: string;
  /** The specific days it takes place, when the source lists them (YYYY-MM-DD). */
  days: string[];
  /** Opening hours as the source writes them ("from 14:45", "9:00–19:00"). */
  openingHours: string | null;
  venueName: string | null;
  address: string | null;
  /** Edition number when the source states it ("51ª Fiera…"): tells how established the event is. */
  edition: number | null;
  suggestedCompany: SuggestedCompany[];
  source: EventSource;
}
