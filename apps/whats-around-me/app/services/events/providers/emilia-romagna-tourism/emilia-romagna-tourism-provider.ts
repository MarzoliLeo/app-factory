import type { Event } from "../../../../models/event";
import type { Coordinates } from "../../../../models/location";
import { distanceKm } from "../../../geo/distance";
import type { EventProvider, EventQuery } from "../../event-provider";
import type { ErtEvent, ErtLocation } from "./api-types";
import type { ErtClient } from "./ert-client";
import type { ErtEventMapper } from "./ert-event-mapper";

/** Events from the Emilia-Romagna regional tourism board: fairs, food festivals, exhibitions, Christmas. */
export class EmiliaRomagnaTourismProvider implements EventProvider {
  readonly name = "emilia-romagna-tourism";

  constructor(
    private readonly client: ErtClient,
    private readonly mapper: ErtEventMapper,
  ) {}

  async search(query: EventQuery): Promise<Event[]> {
    const events = await this.client.fetchPublishedActiveEvents();
    return events.flatMap((raw) => {
      if (!overlaps(raw, query)) return [];
      const venue = nearestVenue(raw, query.location);
      if (!venue || distanceKm(query.location, toCoordinates(venue)) > query.radiusKm) return [];
      return [this.mapper.toEvent(raw, venue)];
    });
  }
}

type PlacedLocation = ErtLocation & { lat: number; lng: number };

function overlaps(raw: ErtEvent, query: EventQuery): boolean {
  return raw.dates.to >= query.fromDay && raw.dates.from <= query.toDay;
}

/** Some events happen in several places (e.g. Christmas across a valley): keep the closest one. */
function nearestVenue(raw: ErtEvent, origin: Coordinates): PlacedLocation | null {
  const placed = (raw.locations ?? []).filter((l): l is PlacedLocation => l.lat != null && l.lng != null);
  let nearest: PlacedLocation | null = null;
  for (const location of placed) {
    if (!nearest || distanceKm(origin, toCoordinates(location)) < distanceKm(origin, toCoordinates(nearest))) {
      nearest = location;
    }
  }
  return nearest;
}

function toCoordinates(location: PlacedLocation): Coordinates {
  return { latitude: location.lat, longitude: location.lng };
}
