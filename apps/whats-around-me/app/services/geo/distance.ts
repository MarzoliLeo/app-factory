import type { Coordinates } from "../../models/location";

const EARTH_RADIUS_KM = 6371;

/** Great-circle distance (haversine formula), in kilometres. */
export function distanceKm(from: Coordinates, to: Coordinates): number {
  const dLat = toRadians(to.latitude - from.latitude);
  const dLon = toRadians(to.longitude - from.longitude);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRadians(from.latitude)) * Math.cos(toRadians(to.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * EARTH_RADIUS_KM * Math.asin(Math.sqrt(a));
}

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

/** The square of coordinates that contains a circle: a fast first filter before measuring exact distances. */
export function boxAround(center: Coordinates, radiusKm: number) {
  const latitudeDelta = radiusKm / KM_PER_DEGREE_OF_LATITUDE;
  const longitudeDelta = radiusKm / (KM_PER_DEGREE_OF_LATITUDE * Math.cos(toRadians(center.latitude)));
  return {
    south: center.latitude - latitudeDelta,
    north: center.latitude + latitudeDelta,
    west: center.longitude - longitudeDelta,
    east: center.longitude + longitudeDelta,
  };
}

/** The square of coordinates that contains every point (at least one), and what is within marginKm of them. */
export function boxContaining(points: Coordinates[], marginKm: number) {
  const boxes = points.map((point) => boxAround(point, marginKm));
  return boxes.reduce((whole, box) => ({
    south: Math.min(whole.south, box.south),
    north: Math.max(whole.north, box.north),
    west: Math.min(whole.west, box.west),
    east: Math.max(whole.east, box.east),
  }));
}

/** Kilometres in one degree of latitude (a degree of longitude is this × cos(latitude)). */
export const KM_PER_DEGREE_OF_LATITUDE = 111.32;
