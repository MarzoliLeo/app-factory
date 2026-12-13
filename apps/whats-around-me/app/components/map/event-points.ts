import type { Coordinates } from "../../models/location";
import type { EventListing } from "../../models/event-listing";

/** One dot on the map: where it is drawn and which event it opens. */
export interface EventPoint {
  id: string;
  longitude: number;
  latitude: number;
}

/** ~15 m: events in the same building get their own dot, side by side, visible once zoomed in. */
const SAME_PLACE_SPACING_DEGREES = 0.00015;
/** The map opens on the nearest events, so a dense centre is readable at once; the rest is a drag away. */
const EVENTS_IN_FIRST_VIEW = 12;

/**
 * Every event is its own dot: no clusters with a number, so a crowded area looks crowded. Events at the very same
 * coordinates (one venue, several shows) are spread on a small circle, otherwise they would be one dot.
 */
export function eventPoints(events: EventListing[]): EventPoint[] {
  const seenAt = new Map<string, number>();
  return events.map((event) => {
    const place = `${event.latitude.toFixed(5)},${event.longitude.toFixed(5)}`;
    const index = seenAt.get(place) ?? 0;
    seenAt.set(place, index + 1);
    if (index === 0) return { id: event.id, latitude: event.latitude, longitude: event.longitude };
    const angle = index * 2.4; // golden angle: the dots never line up
    const radius = SAME_PLACE_SPACING_DEGREES * Math.sqrt(index);
    return {
      id: event.id,
      latitude: event.latitude + radius * Math.sin(angle),
      longitude: event.longitude + (radius * Math.cos(angle)) / Math.cos((event.latitude * Math.PI) / 180),
    };
  });
}

/** [[west, south], [east, north]] around the searched place and its nearest events. */
export function firstViewBounds(center: Coordinates, events: EventListing[]): [[number, number], [number, number]] {
  const nearest = [...events].sort((a, b) => a.distanceKm - b.distanceKm).slice(0, EVENTS_IN_FIRST_VIEW);
  const points = [center, ...nearest];
  const longitudes = points.map((point) => point.longitude);
  const latitudes = points.map((point) => point.latitude);
  return [
    [Math.min(...longitudes), Math.min(...latitudes)],
    [Math.max(...longitudes), Math.max(...latitudes)],
  ];
}
