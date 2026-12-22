import { describe, expect, it } from "vitest";

import { CoverageHistoryRepository } from "../../app/services/sources/coverage-history-repository";
import { CoverageRecorder } from "../../app/services/sources/coverage-recorder";
import { SourceBenchmark } from "../../app/services/sources/source-benchmark";
import { SourceFactsRepository } from "../../app/services/sources/source-facts-repository";
import { SourceReporter } from "../../app/services/sources/source-report";
import type { TownList } from "../../app/services/sources/town-coverage";
import { memoryDatabase, migratedSqlite } from "./memory-database";

const NOW = new Date("2026-12-22T12:00:00Z");
/** Three towns a few kilometres apart, one far away, and one over the border. */
const TOWNS: TownList = {
  "emilia-romagna": { "Forlì-Cesena": [["Cesena", 44.139, 12.243], ["Gambettola", 44.117, 12.34], ["Gatteo", 44.11, 12.385]], Parma: [["Bore", 44.72, 9.79]] },
  lombardy: { Como: [["Como", 45.81, 9.08]] },
  ticino: { Mendrisio: [["Chiasso", 45.832, 9.031]] },
};

function database() {
  const sqlite = migratedSqlite();
  const event = (id: string, place: [address: string | null, latitude: number, longitude: number], days: [string, string], duplicateOf: string | null = null) =>
    sqlite
      .prepare(`INSERT INTO event (id, source, title, category, first_day, last_day, days, address, latitude, longitude, suggested_company, url, translations, content_hash, duplicate_of)
        VALUES (?, ?, 'x', 'music', ?, ?, '[]', ?, ?, ?, '[]', 'https://example.com', '{}', 'x', ?)`)
      .run(id, id.split(":")[0]!, days[0], days[1], place[0], place[1], place[2], duplicateOf);
  const cesena: [string, number, number] = ["Piazza del Popolo, Cesena", 44.139, 12.243];
  const soon: [string, string] = ["2026-12-24", "2026-12-24"];
  event("emilia-romagna-tourism:1", cesena, soon);
  event("municipium-cesena:1", cesena, soon, "emilia-romagna-tourism:1");
  // Nearer to Gambettola, but the address says Gatteo.
  event("municipium-gatteo:1", ["Via Roma 13, Gatteo", 44.115, 12.35], ["2027-03-01", "2027-03-02"]);
  event("municipium-gatteo:2", ["Gambettola", 44.117, 12.34], ["2026-12-01", "2026-12-20"]); // over
  event("eventfrog:1", [null, 45.82, 9.06], soon); // nearer to Como, but a source of Ticino
  const imported = (source: string, day: string, status: string, received: number) =>
    sqlite
      .prepare("INSERT INTO import_run (source, started_at, finished_at, status, received, added, updated, unchanged, removed) VALUES (?, ?, ?, ?, ?, 0, 0, 0, 0)")
      .run(source, Date.parse(`${day}T03:00:00Z`), Date.parse(`${day}T03:01:00Z`), status, received);
  imported("municipium-cesena", "2026-12-20", "ok", 10);
  imported("municipium-gatteo", "2026-12-20", "ok", 5);
  imported("municipium-cesena", "2026-12-21", "failed", 0);
  imported("municipium-gatteo", "2026-12-21", "ok", 7);
  return sqlite;
}

function report(sqlite = database()) {
  const db = memoryDatabase(sqlite);
  return new SourceReporter(new SourceFactsRepository(db), new CoverageHistoryRepository(db), new SourceBenchmark(), TOWNS, () => NOW).report();
}

describe("CoverageRecorder", () => {
  it("saves one row a day for each area, and only once", async () => {
    const sqlite = database();
    const db = memoryDatabase(sqlite);
    const recorder = new CoverageRecorder(new SourceFactsRepository(db), new CoverageHistoryRepository(db), TOWNS);
    await recorder.run(NOW);
    await recorder.run(NOW);
    expect(sqlite.prepare("SELECT * FROM area_coverage ORDER BY area").all().map((row) => ({ ...row }))).toEqual([
      { area: "emilia-romagna", day: "2026-12-22", covered_towns: 2, events: 2 },
      { area: "lombardy", day: "2026-12-22", covered_towns: 0, events: 0 },
      { area: "ticino", day: "2026-12-22", covered_towns: 1, events: 1 },
    ]);
  });
});

describe("SourceReporter", () => {
  it("says how much of each area has events to come, province by province", async () => {
    const [romagna, ticino, lombardy] = (await report()).areas;
    expect(romagna!.coverage).toEqual({
      towns: 4,
      covered: 2,
      events: 2, // the double one is not one more event
      soon: 1,
      provinces: [
        { name: "Forlì-Cesena", towns: 3, covered: 2, missing: ["Gambettola"] },
        { name: "Parma", towns: 1, covered: 0, missing: ["Bore"] },
      ],
    });
    expect(ticino!.coverage).toMatchObject({ towns: 1, covered: 1 });
    expect(lombardy!.coverage).toMatchObject({ towns: 1, covered: 0, events: 0 });
  });

  it("says which towns only one source covers", async () => {
    const { sources } = (await report()).areas[0]!;
    const towns = Object.fromEntries(sources.map(({ source, towns: own, started }) => [source.id, { ...own, started }]));
    expect(towns).toEqual({
      "emilia-romagna-tourism": { covered: 1, onlyHere: 0, started: false },
      municipium: { covered: 2, onlyHere: 1, started: true },
      "regional-fairs": { covered: 0, onlyHere: 0, started: false },
    });
  });

  it("keeps the events of the day before when an import fails", async () => {
    expect((await report()).areas[0]!.trend).toEqual([{ day: "2026-12-20", value: 15 }, { day: "2026-12-21", value: 17 }]);
  });

  it("shows the saved days, then how it is now in place of this morning", async () => {
    const sqlite = database();
    sqlite.exec("INSERT INTO area_coverage VALUES ('emilia-romagna', '2026-12-21', 1, 1), ('emilia-romagna', '2026-12-22', 1, 1), ('ticino', '2026-12-21', 0, 0)");
    expect((await report(sqlite)).areas[0]!.history).toEqual([{ day: "2026-12-21", value: 1 }, { day: "2026-12-22", value: 2 }]);
  });

  it("spaces a long history out, always ending with today", async () => {
    const sqlite = database();
    const insert = sqlite.prepare("INSERT INTO area_coverage VALUES ('emilia-romagna', ?, 1, 1)");
    for (let ago = 1; ago <= 100; ago += 1) insert.run(new Date(NOW.getTime() - ago * 86_400_000).toISOString().slice(0, 10));
    const { history } = (await report(sqlite)).areas[0]!;
    expect(history).toHaveLength(51);
    expect(history.slice(-2)).toEqual([{ day: "2026-12-20", value: 1 }, { day: "2026-12-22", value: 2 }]);
  });

  it("counts the sites to contact and lists the work by hand", async () => {
    const { areas, manualTasks } = await report();
    expect(areas.map(({ contacts }) => contacts.to_write)).toEqual([149, 57, 2]);
    expect(manualTasks.length).toBeGreaterThan(0);
  });
});
