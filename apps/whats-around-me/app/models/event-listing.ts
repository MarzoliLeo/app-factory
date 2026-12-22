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
  /** Set when the event is for adults and this visitor may not see it: its details are missing (closedListing). */
  ageGate?: AgeGate;
}
