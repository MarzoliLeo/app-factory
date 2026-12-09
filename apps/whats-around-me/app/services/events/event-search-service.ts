import type { DayRange } from "../../models/day-range";
import type { Event } from "../../models/event";
import type { EventListing } from "../../models/event-listing";
import type { Location } from "../../models/location";
import { distanceKm } from "../geo/distance";
import type { TravelTimeEstimator } from "../geo/travel-time-estimator";
import type { EventProvider, EventQuery } from "./event-provider";

export interface EventSearchResult {
  listings: EventListing[];
  /** Providers that failed this time; the list is still shown, flagged as possibly incomplete. */
  failedProviders: string[];
}

/** Asks every provider for events near a location in a range of days, and turns them into one sorted list. */
export class EventSearchService {
  private static readonly RADIUS_KM = 40;

  constructor(
    private readonly providers: EventProvider[],
    private readonly travelTime: TravelTimeEstimator,
  ) {}

  async findNear(location: Location, range: DayRange): Promise<EventSearchResult> {
    const query: EventQuery = { location, radiusKm: EventSearchService.RADIUS_KM, fromDay: range.from, toDay: range.to };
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
        return day ? [this.toListing(event, location, day)] : [];
      })
      .sort(byNextDayThenDistance);
    return { listings, failedProviders };
  }

  private toListing(event: Event, origin: Location, nextDay: string): EventListing {
    const km = distanceKm(origin, event);
    return { ...event, distanceKm: km, travel: this.travelTime.estimate(km), nextDay };
  }
}

/**
 * The first day the event is on inside the range, or null if it is not on at all.
 * Events with a list of days (e.g. "every Sunday") must have one of those days in the range;
 * continuous events (an exhibition) only need to overlap it.
 */
function firstDayWithin(event: Event, range: DayRange): string | null {
  if (event.days.length > 0) {
    return event.days.find((day) => day >= range.from && day <= range.to) ?? null;
  }
  if (event.lastDay < range.from || event.firstDay > range.to) return null;
  return event.firstDay > range.from ? event.firstDay : range.from;
}

function byNextDayThenDistance(a: EventListing, b: EventListing): number {
  return a.nextDay.localeCompare(b.nextDay) || a.distanceKm - b.distanceKm;
}
