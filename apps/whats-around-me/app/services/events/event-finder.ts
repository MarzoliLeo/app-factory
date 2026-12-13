import type { DayRange } from "../../models/day-range";
import type { Location } from "../../models/location";
import type { Locale } from "../../i18n/messages";
import type { EventSearchResult } from "./event-search-service";

/** Finds the events near a place in a range of days, as one sorted list. */
export interface EventFinder {
  findNear(location: Location, range: DayRange, language: Locale): Promise<EventSearchResult>;
}
