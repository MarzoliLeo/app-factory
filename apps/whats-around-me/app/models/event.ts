// What an event is for this app, independent of where it comes from.
// Every source is translated into this shape. UI labels for these values live in app/i18n.

import type { Coordinates } from "./location";

export const EVENT_CATEGORIES = [
  "music",
  "theatre",
  "film",
  "art",
  "fair",
  "food-festival",
  "celebration",
  "sport",
  "family",
  "other",
] as const;

export type EventCategory = (typeof EVENT_CATEGORIES)[number];

/** Who the event suits best: from the source when it says so, otherwise estimated from the category. */
export const SUGGESTED_COMPANIES = ["solo", "couple", "friends", "family", "large-group", "everyone"] as const;

export type SuggestedCompany = (typeof SUGGESTED_COMPANIES)[number];

export interface EventSource {
  /** Machine name of the provider, e.g. "ticketmaster". */
  provider: string;
  /** The event's own page at the source. Licence credits live in models/data-source.ts. */
  url: string;
}

/** The event's cover picture, as the source publishes it. Shown with its credit and licence. */
export interface EventImage {
  url: string;
  width: number | null;
  height: number | null;
  /** Author or owner, as the source writes it ("Archivio Comune di Gatteo"). */
  credit: string | null;
  /** "CC BY-NC-SA 3.0". */
  licence: string | null;
  licenceUrl: string | null;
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
  /** Null when the source has no picture: the card shows a placeholder icon. */
  image: EventImage | null;
  source: EventSource;
}
