import type { Event, EventCategory, SuggestedCompany } from "../../../../models/event";
import type { TicketmasterEvent } from "./api-types";

/** Translates one Ticketmaster event into our Event model. Pure: no I/O. */
export class TicketmasterEventMapper {
  static readonly PROVIDER = "ticketmaster";

  private static readonly CATEGORY_BY_SEGMENT: Readonly<Record<string, EventCategory>> = {
    Music: "music",
    "Arts & Theatre": "theatre",
    Film: "film",
    Sports: "sport",
    Family: "family",
  };

  /** Ticketmaster does not say who an event suits, so we estimate it from the category. */
  private static readonly COMPANY_BY_CATEGORY: Readonly<Record<EventCategory, SuggestedCompany[]>> = {
    music: ["couple", "friends"],
    theatre: ["solo", "couple"],
    film: ["solo", "couple"],
    art: ["solo", "couple"],
    fair: ["everyone", "large-group"],
    "food-festival": ["friends", "large-group"],
    celebration: ["friends", "large-group"],
    sport: ["friends", "large-group"],
    family: ["family"],
    other: ["everyone"],
  };

  /** Null when the venue has no coordinates: we could not place it near the user. */
  toEvent(raw: TicketmasterEvent): Event | null {
    const venue = raw._embedded?.venues?.[0];
    if (!venue?.location) return null;

    const category = TicketmasterEventMapper.CATEGORY_BY_SEGMENT[raw.classifications?.[0]?.segment?.name ?? ""] ?? "other";
    const firstDay = raw.dates.start.localDate;
    return {
      id: `${TicketmasterEventMapper.PROVIDER}:${raw.id}`,
      title: raw.name,
      description: raw.description ?? raw.info ?? null,
      category,
      firstDay,
      lastDay: raw.dates.end?.localDate ?? firstDay,
      days: [],
      openingHours: null,
      venueName: venue.name ?? null,
      address: [venue.address?.line1, venue.city?.name].filter(Boolean).join(", ") || null,
      latitude: Number(venue.location.latitude),
      longitude: Number(venue.location.longitude),
      edition: null,
      suggestedCompany: TicketmasterEventMapper.COMPANY_BY_CATEGORY[category],
      source: { provider: TicketmasterEventMapper.PROVIDER, url: raw.url, attribution: null },
    };
  }
}
