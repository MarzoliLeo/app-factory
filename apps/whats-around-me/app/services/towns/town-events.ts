import type { Locale } from "../../i18n/messages";
import type { DayRange } from "../../models/day-range";
import type { EventCategory } from "../../models/event";
import type { EventListing } from "../../models/event-listing";
import { isAbout, MIN_EVENTS, TOWN_RADIUS_KM, type Topic } from "../../models/town-page";
import type { Town } from "../../models/towns";
import type { EventFinder } from "../events/event-finder";
import type { FeaturedEvents } from "../featured/featured-events";
import { distanceKm } from "../geo/distance";

export interface TownPageEvents {
  /** The first ones, whole. */
  events: EventListing[];
  total: number;
  /** The most frequent kinds, for the introduction. */
  categories: EventCategory[];
  /** Enough events for Google to show the page. */
  worthShowing: boolean;
}

/** As many as anyone sees in a search without an account: Google and visitors get the same page. */
const SHOWN = 10;
const NAMED_CATEGORIES = 3;
/** Eventfrog's events are already on its own site, well placed on Google: alone they do not justify a page of ours. */
const ELSEWHERE = /^eventfrog/;

/** The events of a town page: the same search as everyone's, from the same cache, but only what is in the town. */
export class TownEvents {
  constructor(
    private readonly events: EventFinder,
    private readonly featured: Pick<FeaturedEvents, "putFirst">,
  ) {}

  async find(town: Town, topic: Topic, range: DayRange, locale: Locale): Promise<TownPageEvents> {
    const place = { name: town.name[locale], latitude: town.latitude, longitude: town.longitude };
    const { listings } = await this.events.findNear(place, range, locale);
    // A page open to everyone has no events for adults.
    const own = listings.filter((event) => !event.adultsOnly && distanceKm(town, event) <= TOWN_RADIUS_KM && isAbout(topic, event));
    return {
      events: (await this.featured.putFirst(own)).slice(0, SHOWN),
      total: own.length,
      categories: mostFrequent(own),
      worthShowing: own.filter(({ source }) => !ELSEWHERE.test(source.provider)).length >= MIN_EVENTS,
    };
  }
}

function mostFrequent(events: EventListing[]): EventCategory[] {
  const counts = new Map<EventCategory, number>();
  for (const { category } of events) if (category !== "other") counts.set(category, (counts.get(category) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1]).slice(0, NAMED_CATEGORIES).map(([category]) => category);
}
