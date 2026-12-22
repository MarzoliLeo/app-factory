// Events for adults (18+): who may see them, and what everyone else receives instead.

import { isDay } from "./day-range";
import type { EventListing } from "./event-listing";
import { illustrationImage, illustrationsOf } from "./illustration";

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
 * is any of our illustrative images of that type.
 */
export function closedListing(event: EventListing, gate: AgeGate): EventListing {
  const [image] = illustrationsOf(event.category);
  return {
    ...event,
    title: "",
    description: null,
    openingHours: null,
    venueName: null,
    address: null,
    latitude: Number(event.latitude.toFixed(AREA_DECIMALS)),
    longitude: Number(event.longitude.toFixed(AREA_DECIMALS)),
    distanceKm: Math.round(event.distanceKm),
    edition: null,
    suggestedCompany: [],
    admission: null,
    image: illustrationImage(image),
    source: { provider: event.source.provider, url: "" },
    organiser: null,
    ageGate: gate,
  };
}
