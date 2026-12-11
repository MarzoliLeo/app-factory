import { describe, expect, it } from "vitest";

import type { EventListing } from "../../app/models/event-listing";
import { datedFirstThenByDayAndDistance } from "../../app/services/events/event-search-service";

const listing = (id: string, nextDay: string, distanceKm: number, ongoing: boolean) => ({ id, nextDay, distanceKm, ongoing }) as EventListing;

describe("result order", () => {
  it("puts events with a date first, by day then distance, and events already running last, nearest first", () => {
    const sorted = [
      listing("market-far", "2026-12-11", 30, true),
      listing("concert-24", "2026-12-24", 2, false),
      listing("market-near", "2026-12-11", 3, true),
      listing("fair-13-far", "2026-12-13", 20, false),
      listing("fair-13-near", "2026-12-13", 5, false),
    ].sort(datedFirstThenByDayAndDistance);
    expect(sorted.map((event) => event.id)).toEqual(["fair-13-near", "fair-13-far", "concert-24", "market-near", "market-far"]);
  });
});
