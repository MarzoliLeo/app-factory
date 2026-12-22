import type { Coordinates } from "../../models/location";
import type { EventOutline } from "../../models/event-listing";

/** The map opens on the nearest events, so a dense centre is readable at once; the rest is a drag away. */
const EVENTS_IN_FIRST_VIEW = 12;

/** [[west, south], [east, north]] around the searched place and its nearest events. */
export function firstViewBounds(center: Coordinates, events: EventOutline[]): [[number, number], [number, number]] {
  const nearest = [...events].sort((a, b) => a.distanceKm - b.distanceKm).slice(0, EVENTS_IN_FIRST_VIEW);
  const points = [center, ...nearest];
  const longitudes = points.map((point) => point.longitude);
  const latitudes = points.map((point) => point.latitude);
  return [
    [Math.min(...longitudes), Math.min(...latitudes)],
    [Math.max(...longitudes), Math.max(...latitudes)],
  ];
}
