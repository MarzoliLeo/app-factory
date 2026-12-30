import type { AgeGate } from "./adults-only";
import type { Event } from "./event";

export type TravelMode = "walking" | "driving";

export interface TravelEstimate {
  mode: TravelMode;
  minutes: number;
}

/** An event as shown in the list: the event plus everything that depends on where the user is. */
export interface EventListing extends Event {
  distanceKm: number;
  travel: TravelEstimate;
  /** The next day the event is on (today if it is running now), YYYY-MM-DD. */
  nextDay: string;
  /** Already running before the chosen days: listed after the events with a date, showing when it ends. */
  ongoing: boolean;
  /** Put on top by its organiser: with the golden frame. */
  featured?: true;
  /** Set when the event is for adults and this visitor may not see it: its details are missing (closedListing). */
  ageGate?: AgeGate;
}

/** How many events travel whole at a time: with the search, and each time the list goes on. */
export const EVENTS_AT_A_TIME = 60;

const OUTLINE_FIELDS = [
  "id", "title", "category", "firstDay", "lastDay", "days", "latitude", "longitude", "image", "distanceKm", "travel", "nextDay", "ongoing", "featured", "ageGate",
] as const satisfies readonly (keyof EventListing)[];

/**
 * What the list and the map need to know of every event, however many they are: when, where, which picture. The rest
 * (EventContent) is much heavier and arrives a little at a time, just before it is seen.
 */
export type EventOutline = Pick<EventListing, (typeof OUTLINE_FIELDS)[number]>;
export type EventContent = Omit<EventListing, keyof EventOutline>;

export function outlineOf(event: EventListing): EventOutline {
  return Object.fromEntries(OUTLINE_FIELDS.filter((field) => event[field] !== undefined).map((field) => [field, event[field]])) as EventOutline;
}

/** An event read from the database without a search, so without distances. */
export function contentOf(event: Event): EventContent {
  const { description, openingHours, venueName, address, edition, suggestedCompany, admission, source, organiser, adultsOnly, morePhotos } = event;
  return { description, openingHours, venueName, address, edition, suggestedCompany, admission, source, organiser, ...(morePhotos && { morePhotos }), ...(adultsOnly && { adultsOnly }) };
}

/** The first events of a search are sent whole. */
export function isWhole(event: EventOutline | EventListing): event is EventListing {
  return "source" in event;
}
