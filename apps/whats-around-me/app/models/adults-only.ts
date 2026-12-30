// Events for adults (18+): who may see them, and what everyone else receives instead.

import { isDay } from "./day-range";
import type { EventContent, EventListing } from "./event-listing";
import { ILLUSTRATIONS, illustrationImage } from "./illustration";

const ADULT_AGE = 18;

/**
 * Why an event for adults is closed to this visitor: they are not signed in, we do not know their age, or they are
 * under 18. Age unknown counts as under 18.
 */
export type AgeGate = "sign-in" | "birth-date" | "minor";

/** `today` is the visitor's day: people come of age on their birthday where they are. */
export function isAdult(birthDate: string, today: string): boolean {
  return `${Number(birthDate.slice(0, 4)) + ADULT_AGE}${birthDate.slice(4)}` <= today;
}

/** A real day on which someone alive today can have been born. */
export function isBirthDate(value: unknown, today: string): value is string {
  return isDay(value) && value <= today && Number(value.slice(0, 4)) >= Number(today.slice(0, 4)) - 120;
}

/** About a kilometre: enough for a pin in the right area, not for an address. */
const AREA_DECIMALS = 2;

/**
 * What leaves the server for a visitor who may not see the event: that there is one, of which type, when and roughly
 * where. Title, text, picture, address and organiser are not sent at all, so no blur has to protect them. The picture
 * is any of our illustrative images of that type, if there is one.
 */
export function closedListing(event: EventListing, gate: AgeGate): EventListing {
  const [image] = ILLUSTRATIONS.of(event.category);
  return {
    ...event,
    ...closedContent(event),
    title: "",
    latitude: Number(event.latitude.toFixed(AREA_DECIMALS)),
    longitude: Number(event.longitude.toFixed(AREA_DECIMALS)),
    distanceKm: Math.round(event.distanceKm),
    image: image ? illustrationImage(image) : null,
    ageGate: gate,
  };
}

/** The same for the part of an event that is sent on its own (pages/event-contents.ts). */
export function closedContent(event: Pick<EventContent, "source" | "adultsOnly">): EventContent {
  return {
    description: null,
    openingHours: null,
    venueName: null,
    address: null,
    edition: null,
    suggestedCompany: [],
    admission: null,
    source: { provider: event.source.provider, url: "" },
    organiser: null,
    morePhotos: undefined,
    adultsOnly: event.adultsOnly,
  };
}
