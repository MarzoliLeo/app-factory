import type { DayRange } from "../../models/day-range";
import type { Event } from "../../models/event";
import type { EventListing } from "../../models/event-listing";
import { daysWithin, firstDayWithin, startedBefore } from "../../models/event-schedule";
import type { Location } from "../../models/location";
import { SEARCH_RADIUS_KM } from "../../models/search-area";
import { distanceKm } from "../geo/distance";
import type { TravelTimeEstimator } from "../geo/travel-time-estimator";
import type { EventFinder } from "./event-finder";
import type { EventProvider, EventQuery } from "./event-provider";
import type { Locale } from "../../i18n/messages";

export interface EventSearchResult {
  listings: EventListing[];
  /** Providers that failed this time; the list is still shown, flagged as possibly incomplete. */
  failedProviders: string[];
}

/** Asks every provider for events near a location in a range of days, and turns them into one sorted list. */
export class EventSearchService implements EventFinder {
  constructor(
    private readonly providers: EventProvider[],
    private readonly travelTime: TravelTimeEstimator,
  ) {}

  async findNear(location: Location, range: DayRange, language: Locale): Promise<EventSearchResult> {
    const query: EventQuery = {
      location,
      radiusKm: SEARCH_RADIUS_KM,
      fromDay: range.from,
      toDay: range.to,
      language,
    };
    const results = await Promise.allSettled(this.providers.map((provider) => provider.search(query)));

    const events: Event[] = [];
    const failedProviders: string[] = [];
    results.forEach((result, index) => {
      const provider = this.providers[index];
      if (result.status === "fulfilled") {
        events.push(...result.value);
      } else {
        failedProviders.push(provider.name);
        console.error(`Event provider "${provider.name}" failed`, result.reason);
      }
    });

    const listings = events
      .flatMap((event) => {
        const day = firstDayWithin(event, range);
        if (!day) return [];
        return [this.toListing({ ...event, days: daysWithin(event, range) }, location, day, startedBefore(event, range))];
      })
      .sort(datedFirstThenByDayAndDistance);
    return { listings, failedProviders };
  }

  private toListing(event: Event, origin: Location, nextDay: string, ongoing: boolean): EventListing {
    const km = distanceKm(origin, event);
    return { ...event, distanceKm: km, travel: this.travelTime.estimate(km), nextDay, ongoing };
  }
}

/** Events with a date in the range first, by day then distance; then the ones already running, nearest first. */
export function datedFirstThenByDayAndDistance(a: EventListing, b: EventListing): number {
  return Number(a.ongoing) - Number(b.ongoing) || a.nextDay.localeCompare(b.nextDay) || a.distanceKm - b.distanceKm;
}
