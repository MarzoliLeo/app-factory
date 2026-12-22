import { describe, expect, it } from "vitest";

import { firstViewBounds } from "../../app/components/map/event-points";
import { MapGroups, MAX_MAP_ZOOM } from "../../app/components/map/map-groups";
import { eventsWithin, MAP_DISTANCES_KM, zoneBounds, zoneCircle } from "../../app/components/map/map-distance";
import type { EventListing } from "../../app/models/event-listing";
import { SEARCH_RADIUS_KM } from "../../app/models/search-area";
import { distanceKm } from "../../app/services/geo/distance";

const listing = (id: string, latitude: number, longitude: number, distanceKm = 1) =>
  ({ id, latitude, longitude, distanceKm }) as EventListing;

describe("pins on the map", () => {
  // ~110 m apart: far enough to be told apart close up, too close from far away.
  const near = [listing("far-one", 44.101, 12.2, 3), listing("close-one", 44.1, 12.2, 1)];

  it("groups events that would overlap, nearest first, and splits them when the map comes closer", () => {
    const [group] = new MapGroups(near).marksAt(11.6);
    expect(group.kind).toBe("group");
    if (group.kind !== "group") return;
    expect(group.events.map((event) => event.id)).toEqual(["close-one", "far-one"]);
    expect(group.splitsAtZoom).toBeLessThanOrEqual(MAX_MAP_ZOOM);
    const close = new MapGroups(near).marksAt(group.splitsAtZoom);
    expect(close.map((mark) => mark.kind)).toEqual(["event", "event"]);
  });

  it("keeps events far apart as their own pins", () => {
    const marks = new MapGroups([listing("a", 44.1, 12.2), listing("b", 44.5, 12.9)]).marksAt(11);
    expect(marks.map((mark) => mark.key).sort()).toEqual(["a", "b"]);
  });

  it("never splits events at the very same spot: they stay one group, to be listed", () => {
    const sameVenue = [listing("a", 44.1, 12.2), listing("b", 44.1, 12.2), listing("c", 44.1, 12.2)];
    const marks = new MapGroups(sameVenue).marksAt(MAX_MAP_ZOOM);
    expect(marks).toHaveLength(1);
    const [group] = marks;
    expect(group.kind === "group" && group.splitsAtZoom).toBeGreaterThan(MAX_MAP_ZOOM);
  });

  it("draws only what is inside the box", () => {
    const groups = new MapGroups([listing("a", 44.1, 12.2), listing("b", 44.5, 12.9)]);
    expect(groups.marksAt(11, [12, 44, 12.5, 44.3]).map((mark) => mark.key)).toEqual(["a"]);
  });

  it("names a group by its events, so the same group keeps its pin while the map moves", () => {
    const [first] = new MapGroups(near).marksAt(10);
    const [again] = new MapGroups([...near].reverse()).marksAt(10.8);
    expect(first.key).toBe(again.key);
  });

  it("opens on the searched place and the nearest events, leaving the far ones out of the first view", () => {
    const near = Array.from({ length: 12 }, (_, i) => listing(`near-${i}`, 44.1 + i * 0.001, 12.2, 1 + i));
    const far = listing("far", 46, 9, 300);
    const [[west, south], [east, north]] = firstViewBounds({ latitude: 44.1, longitude: 12.2 }, [far, ...near]);
    expect([west, south, east]).toEqual([12.2, 44.1, 12.2]);
    expect(north).toBeCloseTo(44.111);
  });
});

describe("distance filter on the map", () => {
  const center = { latitude: 44.1, longitude: 12.2 };

  it("keeps the events within the chosen distance, the edge included", () => {
    const events = [listing("a", 44.1, 12.2, 2), listing("b", 44.1, 12.2, 5), listing("c", 44.1, 12.2, 12)];
    expect(eventsWithin(events, 5).map((event) => event.id)).toEqual(["a", "b"]);
    expect(eventsWithin(events, 40).map((event) => event.id)).toEqual(["a", "b", "c"]);
  });

  it("offers the whole search as the largest distance", () => {
    expect(MAP_DISTANCES_KM.at(-1)).toBe(SEARCH_RADIUS_KM);
  });

  it("draws a closed circle whose every point is at the chosen distance", () => {
    const ring = zoneCircle(center, 10).geometry.coordinates[0];
    expect(ring[0]).toEqual(ring.at(-1));
    for (const [longitude, latitude] of ring) expect(distanceKm(center, { latitude, longitude })).toBeCloseTo(10, 0);
  });

  it("frames the whole zone", () => {
    const [[west, south], [east, north]] = zoneBounds(center, 10);
    expect(distanceKm(center, { latitude: north, longitude: 12.2 })).toBeCloseTo(10, 1);
    expect(distanceKm(center, { latitude: south, longitude: 12.2 })).toBeCloseTo(10, 1);
    expect(distanceKm(center, { latitude: 44.1, longitude: east })).toBeCloseTo(10, 0);
    expect(distanceKm(center, { latitude: 44.1, longitude: west })).toBeCloseTo(10, 0);
  });
});
