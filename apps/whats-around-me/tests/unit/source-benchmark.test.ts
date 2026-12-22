import { describe, expect, it } from "vitest";

import { scoreOf, type SourceMeasures } from "../../app/models/source-score";
import { SourceBenchmark } from "../../app/services/sources/source-benchmark";
import { SourceFactsRepository } from "../../app/services/sources/source-facts-repository";
import { memoryDatabase, migratedSqlite } from "./memory-database";

const BEST: SourceMeasures = {
  events: 100, opened: 200, actions: 80, newPerMonth: 120, uniqueShare: 1, variety: 0.9, placeShare: 1, timesShare: 1,
  descriptionShare: 1, priceShare: 1, daysAhead: 30, importsOkShare: 1, daysSinceNew: 1,
};

describe("scoreOf", () => {
  it("gives full marks to a source that does everything well", () => {
    expect(scoreOf(BEST)).toEqual({ interest: 100, contribution: 100, quality: 100, reliability: 100, total: 100, verdict: "keep" });
  });

  it("gives no total before enough people opened its events", () => {
    expect(scoreOf({ ...BEST, opened: 99 })).toMatchObject({ interest: null, contribution: 100, total: null, verdict: "too-early" });
  });

  it("weighs the four parts, interest most of all", () => {
    expect(scoreOf({ ...BEST, events: 100_000, actions: 0 })).toMatchObject({ interest: 0, total: 60, verdict: "keep" });
    expect(scoreOf({ ...BEST, events: 100_000, actions: 0, importsOkShare: 0, daysSinceNew: 40 })).toMatchObject({ total: 45, verdict: "watch" });
  });

  it("asks to reconsider a source nobody opens, that brings little and breaks", () => {
    const poor = { ...BEST, events: 10_000, actions: 0, newPerMonth: 0, uniqueShare: 0.2, variety: 0, timesShare: 0, priceShare: 0, importsOkShare: 0.5, daysSinceNew: 30 };
    expect(scoreOf(poor)).toMatchObject({ verdict: "reconsider" });
  });

  it("judges on what is known when a measure is missing", () => {
    expect(scoreOf({ ...BEST, newPerMonth: null, daysAhead: null })).toMatchObject({ contribution: 100, quality: 100 });
  });
});

describe("SourceBenchmark", () => {
  const NOW = new Date("2026-12-22T12:00:00Z");
  const day = (daysAgo: number) => NOW.getTime() - daysAgo * 24 * 60 * 60 * 1000;

  async function run() {
    const sqlite = migratedSqlite();
    const event = (id: string, source: string, category: string, first: string, address: string, duplicateOf: string | null = null) =>
      sqlite
        .prepare(`INSERT INTO event (id, source, title, category, first_day, last_day, days, address, opening_hours, latitude, longitude, suggested_company, url, translations, content_hash, duplicate_of)
          VALUES (?, ?, 'x', ?, ?, '2027-01-31', '[]', ?, '21:00', 44, 12, '[]', 'https://example.com', '{}', 'x', ?)`)
        .run(id, source, category, first, address, duplicateOf);
    event("emilia-romagna-tourism:1", "emilia-romagna-tourism", "music", "2026-12-24", "Via Roma 1");
    event("municipium-forli:1", "municipium-forli", "music", "2026-12-24", "Forlì", "emilia-romagna-tourism:1");
    event("municipium-forli:2", "municipium-forli", "art", "2026-12-30", "Via Roma 1, Forlì");
    event("municipium-cento:1", "municipium-cento", "music", "2026-12-01", "47121 Cento FE");
    event("municipium-cento:2", "municipium-cento", "art", "2026-12-26", "Piazza Guercino");
    event("municipium-lombardy-monza:1", "municipium-lombardy-monza", "art", "2026-12-26", "Monza");
    const imported = (source: string, daysAgo: number, status: string, received: number, added: number) =>
      sqlite
        .prepare("INSERT INTO import_run (source, started_at, finished_at, status, received, added, updated, unchanged, removed) VALUES (?, ?, ?, ?, ?, ?, 0, 0, 0)")
        .run(source, day(daysAgo), day(daysAgo), status, received, added);
    imported("municipium-forli", 10, "ok", 20, 20);
    imported("municipium-forli", 4, "ok", 25, 5);
    imported("municipium-cento", 3, "failed", 0, 0);
    imported("municipium-cento", 2, "ok", 6, 1);
    sqlite.exec("INSERT INTO source_engagement VALUES ('municipium-forli', '2026-12-20', 30, 2, 3, 4), ('municipium-cento', '2026-12-21', 5, 0, 0, 1), ('municipium-forli', '2026-01-01', 999, 0, 0, 0)");
    const sources = new SourceBenchmark().run(await new SourceFactsRepository(memoryDatabase(sqlite)).read("2026-10-23"), NOW);
    return (id: string) => sources.find(({ source }) => source.id === id)!;
  }

  it("measures the towns of one platform together", async () => {
    const { measures, score } = (await run())("towns-emilia-romagna");
    expect(measures).toEqual({
      events: 4,
      opened: 35, // January is out of the two months
      actions: 10,
      newPerMonth: 18, // 6 in 10 days, without the first import
      uniqueShare: 0.75,
      variety: Math.log(2) / Math.log(10),
      placeShare: 0.5, // a postcode is not a place
      timesShare: 1,
      descriptionShare: 0,
      priceShare: 0,
      daysAhead: 4,
      importsOkShare: 0.75,
      daysSinceNew: 2,
    });
    expect(score.verdict).toBe("too-early");
  });

  it("lists each town, and keeps the areas apart", async () => {
    const of = await run();
    expect(of("towns-emilia-romagna").members.map(({ name, measures }) => [name, measures.events])).toEqual([["municipium-cento", 2], ["municipium-forli", 2]]);
    expect(of("towns-lombardy").measures.events).toBe(1);
  });

  it("counts an event as shared for both sources that have it", async () => {
    expect((await run())("emilia-romagna-tourism").measures.uniqueShare).toBe(0);
  });

  it("answers for a source that never ran", async () => {
    expect((await run())("eventfrog")).toMatchObject({ measures: { events: 0, newPerMonth: null, importsOkShare: null }, score: { total: null } });
  });
});
