import type { DayRange } from "../models/day-range";
import { matchesFilter, type FilterChoice } from "../models/event-filter";
import type { EventListing } from "../models/event-listing";
import type { Location } from "../models/location";
import type { EventFinder } from "./events/event-finder";
import type { FeaturedEvents } from "./featured/featured-events";
import { GeocodingUnavailableError } from "./geo/fallback-geocoder";
import type { Geocoder, GeocodingLanguage } from "./geo/geocoder";
import type { PlaceAccess, PlaceAllowance } from "./search/allowance/place-allowance";

/** What the user asked for: a typed place, or the device's coordinates. */
export type PlaceRequest =
  | { kind: "text"; text: string; language: GeocodingLanguage }
  | { kind: "coordinates"; latitude: number; longitude: number; language: GeocodingLanguage };

export interface FindEventsOptions {
  /** Only these kinds of event; empty = all. Applied before the limit, so everyone gets the first ones that match. */
  filter?: FilterChoice[];
  /** How many events the visitor's plan shows. */
  limit: number;
  /** Which places the visitor's plan opens; null = all of them. */
  allowance?: Pick<PlaceAllowance, "check" | "use"> | null;
  /** A shared event: always among the visible ones, so the link opens it also beyond the limits. */
  sharedId?: string | null;
}

export type FindEventsResult =
  | { status: "place-not-found" }
  /** No geocoding service answered: we cannot tell where the place is. */
  | { status: "location-service-unavailable" }
  /** One place more than the visitor's plan allows. */
  | ({ status: "no-places-left" } & Omit<Extract<PlaceAccess, { open: false }>, "open">)
  | {
      status: "found";
      location: Location;
      /** What the visitor is allowed to see. */
      visible: EventListing[];
      /** How many more there are that their plan does not show. */
      hiddenCount: number;
      incomplete: boolean;
      /** Names of the sources that failed this time (public: they are listed under "Sources"). */
      failedProviders: string[];
    };

/**
 * The home page's single job: from "where are you?" (and optionally "when?") to the list of events nearby.
 * The limits of the visitor's plan (models/plan.ts) are applied here, on the server, so the hidden events never reach
 * the browser.
 */
export class FindEventsUseCase {
  constructor(
    private readonly geocoder: Geocoder,
    private readonly events: EventFinder,
    private readonly featured: Pick<FeaturedEvents, "putFirst">,
  ) {}

  async execute(
    request: PlaceRequest,
    range: DayRange,
    { filter = [], limit, allowance = null, sharedId = null }: FindEventsOptions,
  ): Promise<FindEventsResult> {
    let location: Location | null;
    try {
      location = await this.resolve(request);
    } catch (error) {
      if (error instanceof GeocodingUnavailableError) return { status: "location-service-unavailable" };
      throw error;
    }
    if (!location) return { status: "place-not-found" };

    const access = (await allowance?.check(location)) ?? { open: true };
    if (!access.open && !sharedId) return { status: "no-places-left", secondsLeft: access.secondsLeft, places: access.places };

    const { listings: all, failedProviders } = await this.events.findNear(location, range, request.language);
    // A place without events costs nothing.
    if (access.open && all.length > 0) await allowance?.use(location);
    const matching = filter.length > 0 ? all.filter((event) => matchesFilter(event, filter)) : all;
    const listings = await this.featured.putFirst(matching);
    // A shared link beyond the plan's places opens its event, and only that one.
    const visible = withShared(listings, access.open ? limit : 1, sharedId);
    return {
      status: "found",
      location,
      visible,
      hiddenCount: listings.length - visible.length,
      incomplete: failedProviders.length > 0,
      failedProviders,
    };
  }

  private async resolve(request: PlaceRequest): Promise<Location | null> {
    if (request.kind === "text") {
      const [best] = await this.geocoder.search(request.text, request.language);
      return best ?? null;
    }
    // A missing place name must not block the search: the coordinates are what matters.
    const { latitude, longitude, language } = request;
    return this.geocoder.reverse(latitude, longitude, language).catch(() => ({ name: "", latitude, longitude }));
  }
}

/** The first `limit` events; a shared event further down takes the last place, in its own position by date. */
function withShared(listings: EventListing[], limit: number, sharedId: string | null): EventListing[] {
  const first = listings.slice(0, limit);
  const shared = sharedId ? listings.find((listing) => listing.id === sharedId) : undefined;
  if (!shared || first.includes(shared)) return first;
  return listings.filter((listing) => listing === shared || first.slice(0, limit - 1).includes(listing));
}
