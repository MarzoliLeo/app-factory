import type { Event, EventCategory, EventImage, SuggestedCompany } from "../../../../models/event";
import type { TicketmasterEvent, TicketmasterImage } from "./api-types";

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

  /** Big enough for the open card, without downloading the 2048-pixel version. */
  private static readonly WANTED_WIDTH = 640;

  /** The 3:2 or 16:9 picture closest to WANTED_WIDTH. Ticketmaster states no separate credit or licence. */
  static cover(images: TicketmasterImage[]): EventImage | null {
    const wide = images.filter((image) => image.url?.startsWith("https://") && (image.ratio === "3_2" || image.ratio === "16_9"));
    const candidates = wide.length > 0 ? wide : images.filter((image) => image.url?.startsWith("https://"));
    const distance = (image: TicketmasterImage) => Math.abs((image.width ?? 0) - TicketmasterEventMapper.WANTED_WIDTH);
    const best = [...candidates].sort((a, b) => distance(a) - distance(b))[0];
    if (!best) return null;
    return { url: best.url, width: best.width ?? null, height: best.height ?? null, credit: null, licence: null, licenceUrl: null };
  }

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
      image: TicketmasterEventMapper.cover(raw.images ?? []),
      source: { provider: TicketmasterEventMapper.PROVIDER, url: raw.url },
    };
  }
}
