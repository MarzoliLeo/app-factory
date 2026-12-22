import { describe, expect, it } from "vitest";

import { CachedEventFinder, type SearchResultStore } from "../../app/services/events/cached-event-finder";
import { EventDataVersion } from "../../app/services/events/event-data-version";
import type { EventFinder } from "../../app/services/events/event-finder";
import type { EventSearchResult } from "../../app/services/events/event-search-service";

const CESENA = { name: "Cesena", latitude: 44.1391, longitude: 12.2464 };
const RANGE = { from: "2026-12-13", to: "2026-12-14" };
const FIXED_VERSION = { current: async () => "1" };

function counting(result: EventSearchResult): EventFinder & { calls: number } {
  const finder: EventFinder & { calls: number } = {
    calls: 0,
    findNear: async () => {
      finder.calls++;
      return result;
    },
  };
  return finder;
}

describe("CachedEventFinder", () => {
  it("answers the same search from memory until it expires", async () => {
    let now = 0;
    const inner = counting({ listings: [], failedProviders: [] });
    const finder = new CachedEventFinder(inner, 3600, new Map() as SearchResultStore, undefined, FIXED_VERSION, () => now);

    await finder.findNear(CESENA, RANGE, "en");
    await finder.findNear({ ...CESENA, latitude: 44.13912 }, RANGE, "en");
    expect(inner.calls).toBe(1);

    await finder.findNear(CESENA, RANGE, "it");
    expect(inner.calls).toBe(2);

    now = 3601 * 1000;
    await finder.findNear(CESENA, RANGE, "en");
    expect(inner.calls).toBe(3);
  });

  it("keeps a limited number of events in memory, forgetting the oldest searches first", async () => {
    const inner = counting({ listings: Array.from({ length: 4000 }), failedProviders: [] } as unknown as EventSearchResult);
    const finder = new CachedEventFinder(inner, 3600, new Map() as SearchResultStore, undefined, FIXED_VERSION);
    for (const latitude of [44, 45, 46]) await finder.findNear({ ...CESENA, latitude }, RANGE, "en");
    await finder.findNear({ ...CESENA, latitude: 46 }, RANGE, "en");
    await finder.findNear({ ...CESENA, latitude: 45 }, RANGE, "en");
    expect(inner.calls).toBe(3);
    await finder.findNear({ ...CESENA, latitude: 44 }, RANGE, "en");
    expect(inner.calls).toBe(4);
  });

  it("never keeps a result where a source failed", async () => {
    const inner = counting({ listings: [], failedProviders: ["emilia-romagna-tourism"] });
    const finder = new CachedEventFinder(inner, 3600, new Map() as SearchResultStore, undefined, FIXED_VERSION);
    await finder.findNear(CESENA, RANGE, "en");
    await finder.findNear(CESENA, RANGE, "en");
    expect(inner.calls).toBe(2);
  });

  it("stops using kept results as soon as an import changes the events", async () => {
    // The bug of 2026-12-13: a search made before the first import kept "no events" for an hour.
    let version = "none";
    const inner = counting({ listings: [], failedProviders: [] });
    const finder = new CachedEventFinder(inner, 3600, new Map() as SearchResultStore, undefined, { current: async () => version });
    await finder.findNear(CESENA, RANGE, "en");
    version = "1797160000000";
    await finder.findNear(CESENA, RANGE, "en");
    expect(inner.calls).toBe(2);
  });
});

describe("EventDataVersion", () => {
  it("asks the database at most once a minute, and labels an empty log", async () => {
    let now = 0;
    let latest: Date | null = null;
    let reads = 0;
    const source = { latestChange: async () => (reads++, latest) };
    const version = new EventDataVersion(source, {}, () => now);

    expect(await version.current()).toBe("none");
    latest = new Date(1000);
    now = 30_000;
    expect(await version.current()).toBe("none");
    now = 61_000;
    expect(await version.current()).toBe("1000");
    expect(reads).toBe(2);
  });
});
