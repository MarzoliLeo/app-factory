// What an event is for this app, independent of where it comes from.
// Every source is translated into this shape. UI labels for these values live in app/i18n.

import type { Admission, EventCategory, SuggestedCompany } from "whats-around-me-event-contract";

import type { Coordinates } from "./location";

// Categories and companions are part of the contract with the importers: one list for both sides.
export { EVENT_CATEGORIES, SUGGESTED_COMPANIES } from "whats-around-me-event-contract";
export type { Admission, EventCategory, SuggestedCompany } from "whats-around-me-event-contract";

export interface EventSource {
  /** Machine name of the provider, e.g. "ticketmaster". */
  provider: string;
  /** The event's own page at the source. Licence credits live in models/data-source.ts. */
  url: string;
}

/** The event's cover picture: its own photo, from its organiser or its source, or one of our illustrative images. */
export interface EventImage {
  url: string;
  width: number | null;
  height: number | null;
  /** Author or owner, as the source writes it ("Archivio Comune di Gatteo"). */
  credit: string | null;
  /** "CC BY-NC-SA 3.0". */
  licence: string | null;
  licenceUrl: string | null;
  /** One of our generated images (models/illustration.ts), not a photo of the event: labelled as such. */
  illustrative?: boolean;
}

/** Who published an event straight in the app (see services/submissions). */
export interface EventOrganiser {
  name: string;
  /** Their page for the event (tickets, website); null when they gave none. */
  link: string | null;
  /** The picture is the event's poster: the open event also shows it whole, because it can be read. */
  poster: boolean;
}

export interface Event extends Coordinates {
  /** "<provider>:<id at the provider>", stable across imports. */
  id: string;
  title: string;
  /** The source's own text, never rewritten by us. */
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
  /** Free or paid, as the source states it. Missing or null: the source does not say, so nothing is shown. */
  admission?: Admission | null;
  /** Null for an event without a photo whose type has no illustrative images: the card shows a placeholder icon. */
  image: EventImage | null;
  /** Its other own photos, after `image`: the open event shows them all. Never our illustrative images. */
  morePhotos?: EventImage[];
  source: EventSource;
  /** Missing or null for the events that come from a source. */
  organiser?: EventOrganiser | null;
  /** For adults only: everyone else gets it without its details (models/adults-only.ts). */
  adultsOnly?: boolean;
}
