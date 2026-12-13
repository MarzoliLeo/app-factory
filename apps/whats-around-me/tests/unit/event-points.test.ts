import { describe, expect, it } from "vitest";

import { eventPoints, firstViewBounds } from "../../app/components/map/event-points";
import type { EventListing } from "../../app/models/event-listing";

const listing = (id: string, latitude: number, longitude: number, distanceKm = 1) =>
  ({ id, latitude, longitude, distanceKm }) as EventListing;

describe("event dots on the map", () => {
  it("gives every event its own dot, also several events at the same venue", () => {
    const points = eventPoints([listing("a", 44.1, 12.2), listing("b", 44.1, 12.2), listing("c", 44.1, 12.2), listing("d", 44.5, 12.9)]);
    expect(points.map((point) => point.id)).toEqual(["a", "b", "c", "d"]);
    const places = new Set(points.map((point) => `${point.latitude},${point.longitude}`));
    expect(places.size).toBe(4);
    // Spread stays within a few tens of metres of the venue.
    for (const point of points.slice(0, 3)) {
      expect(Math.abs(point.latitude - 44.1)).toBeLessThan(0.0005);
      expect(Math.abs(point.longitude - 12.2)).toBeLessThan(0.0005);
    }
  });

  it("opens on the searched place and the nearest events, leaving the far ones out of the first view", () => {
    const near = Array.from({ length: 12 }, (_, i) => listing(`near-${i}`, 44.1 + i * 0.001, 12.2, 1 + i));
    const far = listing("far", 46, 9, 300);
    const [[west, south], [east, north]] = firstViewBounds({ latitude: 44.1, longitude: 12.2 }, [far, ...near]);
    expect([west, south, east]).toEqual([12.2, 44.1, 12.2]);
    expect(north).toBeCloseTo(44.111);
  });
});
