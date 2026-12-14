import type { EventListing } from "../../models/event-listing";
import type { Coordinates } from "../../models/location";
import { SEARCH_RADIUS_KM } from "../../models/search-area";
import { boxAround, KM_PER_DEGREE_OF_LATITUDE } from "../../services/geo/distance";

/**
 * The distances the map can focus on, in km. The last one is the whole search: SEARCH_RADIUS_KM, so the map never
 * promises more than the search found. Only the map has this filter; the Events list always shows the whole search.
 */
export const MAP_DISTANCES_KM = [5, 10, 20, SEARCH_RADIUS_KM] as const;
export type MapDistance = (typeof MAP_DISTANCES_KM)[number];

/** The events within that distance of the searched place (the same straight-line distance shown on the cards). */
export function eventsWithin(events: EventListing[], km: MapDistance): EventListing[] {
  return events.filter((event) => event.distanceKm <= km);
}

/** Points on the zone's edge: enough for a smooth circle at any zoom. */
const CIRCLE_POINTS = 96;

/** The zone drawn on the map: a circle of `km` around the place, as a GeoJSON polygon. */
export function zoneCircle(center: Coordinates, km: number) {
  const kmPerDegreeOfLongitude = KM_PER_DEGREE_OF_LATITUDE * Math.cos((center.latitude * Math.PI) / 180);
  const ring = Array.from({ length: CIRCLE_POINTS + 1 }, (_, index) => {
    const angle = (index / CIRCLE_POINTS) * 2 * Math.PI;
    return [center.longitude + (km * Math.cos(angle)) / kmPerDegreeOfLongitude, center.latitude + (km * Math.sin(angle)) / KM_PER_DEGREE_OF_LATITUDE];
  });
  return { type: "Feature" as const, properties: {}, geometry: { type: "Polygon" as const, coordinates: [ring] } };
}

/** [[west, south], [east, north]] around the zone: the view the map moves to when a distance is chosen. */
export function zoneBounds(center: Coordinates, km: number): [[number, number], [number, number]] {
  const box = boxAround(center, km);
  return [
    [box.west, box.south],
    [box.east, box.north],
  ];
}
