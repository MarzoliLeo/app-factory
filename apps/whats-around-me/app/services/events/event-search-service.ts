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

/** Asks every provider for events near a location and turns them into a single sorted list. */
export class EventSearchService {
  private static readonly RADIUS_KM = 40;
  private static readonly WINDOW_DAYS = 60;

  constructor(
    private readonly providers: EventProvider[],
    private readonly travelTime: TravelTimeEstimator,
  ) {}

  async findNear(location: Location, today: Date = new Date()): Promise<EventSearchResult> {
    const query = this.buildQuery(location, today);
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

    const listings = events.map((event) => this.toListing(event, location, query.fromDay)).sort(byNextDayThenDistance);
    return { listings, failedProviders };
  }

  private buildQuery(location: Location, today: Date): EventQuery {
    const lastDay = new Date(today.getTime() + EventSearchService.WINDOW_DAYS * 24 * 60 * 60 * 1000);
    return { location, radiusKm: EventSearchService.RADIUS_KM, fromDay: toDay(today), toDay: toDay(lastDay) };
  }

  private toListing(event: Event, origin: Location, today: string): EventListing {
    const km = distanceKm(origin, event);
    return { ...event, distanceKm: km, travel: this.travelTime.estimate(km), nextDay: nextDayOn(event, today) };
  }
}

/** The next listed day from today; for continuous events, today if already running. */
function nextDayOn(event: Event, today: string): string {
  const listed = event.days.find((day) => day >= today);
  if (listed) return listed;
  return event.firstDay > today ? event.firstDay : today;
}

function byNextDayThenDistance(a: EventListing, b: EventListing): number {
  return a.nextDay.localeCompare(b.nextDay) || a.distanceKm - b.distanceKm;
}

function toDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}
