import { describe, expect, it } from "vitest";
import type { ImportedEvent } from "whats-around-me-event-contract";

import { StoredEventProvider } from "../../app/services/events/stored-event-provider";
import { DuplicateHider } from "../../app/services/import/duplicate-hider";
import { EventImportService } from "../../app/services/import/event-import-service";
import { boxContaining } from "../../app/services/geo/distance";
import type { DuplicateMark } from "../../app/services/import/duplicate-finder";
import type { ImportRunRepository, NewImportRun } from "../../app/services/import/import-run-repository";
import type { EventToWrite, IllustrationRow, StoredEventRepository, StoredEventRow } from "../../app/services/import/stored-event-repository";
import { IllustrationAssigner } from "../../app/services/illustrations/illustration-assigner";

/** The "event" table in memory, with the same public methods as the repository. */
class MemoryEvents {
  rows = new Map<string, StoredEventRow>();
  writes = 0;
  async fingerprintsOf(source: string) {
    const rows = [...this.rows.values()].filter((row) => row.source === source);
    return new Map(rows.map((row) => [row.id, row.contentHash]));
  }
  async write(source: string, events: EventToWrite[], now: Date) {
    for (const { imported, contentHash } of events) {
      const { sourceId, ...fields } = imported;
      const id = `${source}:${sourceId}`;
      const duplicateOf = this.rows.get(id)?.duplicateOf ?? null;
      const illustration = this.rows.get(id)?.illustration ?? null;
      this.rows.set(id, { id, source, ...fields, admission: fields.admission ?? null, organiser: null, contentHash, updatedAt: now, duplicateOf, illustration });
      this.writes++;
    }
  }
  async remove(ids: string[]) {
    ids.forEach((id) => this.rows.delete(id));
    // As the database does (ON DELETE SET NULL).
    for (const row of this.rows.values()) if (row.duplicateOf && ids.includes(row.duplicateOf)) row.duplicateOf = null;
  }
  async inBox() {
    return [...this.rows.values()].filter((row) => row.duplicateOf === null);
  }
  async duplicateCandidates(box: ReturnType<typeof boxContaining>) {
    return [...this.rows.values()]
      .filter((row) => row.latitude >= box.south && row.latitude <= box.north && row.longitude >= box.west && row.longitude <= box.east)
      .map((row) => ({ ...row, hasImage: row.image !== null, hasDescription: row.description !== null }));
  }
  async illustrationsOf(source: string) {
    return [...this.rows.values()].filter((row) => row.source === source) as IllustrationRow[];
  }
  async illustratedIn(_box: unknown, fromDay: string) {
    return [...this.rows.values()].filter((row) => row.illustration !== null && row.lastDay >= fromDay) as IllustrationRow[];
  }
  async setIllustrations(chosen: Map<string, string>) {
    for (const [id, illustration] of chosen) this.rows.get(id)!.illustration = illustration;
  }
  async markDuplicates(marks: DuplicateMark[]) {
    for (const { id, duplicateOf } of marks) this.rows.get(id)!.duplicateOf = duplicateOf;
  }
}

class MemoryRuns {
  runs: NewImportRun[] = [];
  async record(run: NewImportRun) {
    this.runs.push(run);
  }
  async latestPerSource() {
    return [];
  }
}

function event(sourceId: string, overrides: Partial<ImportedEvent> = {}): ImportedEvent {
  return {
    sourceId,
    groupId: null,
    title: `Event ${sourceId}`,
    description: null,
    category: "fair",
    firstDay: "2026-12-13",
    lastDay: "2026-12-14",
    days: [],
    openingHours: null,
    venueName: null,
    address: null,
    latitude: 44.14,
    longitude: 12.25,
    edition: null,
    suggestedCompany: ["everyone"],
    image: null,
    url: `https://example.com/${sourceId}`,
    translations: {},
    ...overrides,
  };
}

const batch = (events: ImportedEvent[], source = "test-source") => ({ contractVersion: 1, source, events });

function service(events = new MemoryEvents(), runs = new MemoryRuns()) {
  let clock = 1_000;
  const now = () => new Date((clock += 1_000));
  const table = events as unknown as StoredEventRepository;
  const importer = new EventImportService(table, runs as unknown as ImportRunRepository, new DuplicateHider(table), new IllustrationAssigner(table, () => "2026-01-01"), now);
  return { importer, events, runs };
}

describe("EventImportService", () => {
  it("adds new events, rewrites changed ones, skips identical ones, removes gone ones, and logs the run", async () => {
    const { importer, events, runs } = service();
    await importer.save(batch([event("1"), event("2"), event("3")]));
    events.writes = 0;
    const result = await importer.save(batch([event("2"), event("3", { title: "New title" }), event("4")]));

    expect(result).toEqual({ status: "ok", received: 3, added: 1, updated: 1, unchanged: 1, removed: 1, message: null });
    expect(events.writes).toBe(2);
    expect([...events.rows.keys()].sort()).toEqual(["test-source:2", "test-source:3", "test-source:4"]);
    expect(events.rows.get("test-source:3")?.title).toBe("New title");
    expect(runs.runs.map((run) => run.status)).toEqual(["ok", "ok"]);
  });

  it("writes nothing when the source has not changed", async () => {
    const { importer, events } = service();
    await importer.save(batch([event("1"), event("2")]));
    events.writes = 0;
    const result = await importer.save(batch([event("1"), event("2")]));
    expect(result).toMatchObject({ added: 0, updated: 0, unchanged: 2, removed: 0 });
    expect(events.writes).toBe(0);
  });

  it("rejects data that breaks the contract and writes nothing", async () => {
    const { importer, events, runs } = service();
    const result = await importer.save(batch([event("1", { firstDay: "13/12/2026" })]));
    expect(result.status).toBe("rejected");
    expect(result.message).toContain("events.0.firstDay");
    expect(events.rows.size).toBe(0);
    expect(runs.runs[0]).toMatchObject({ source: "test-source", status: "rejected" });
  });

  it("keeps the old events when a run brings far fewer (the site probably changed)", async () => {
    const { importer, events } = service();
    await importer.save(batch(Array.from({ length: 12 }, (_, i) => event(String(i)))));
    const result = await importer.save(batch([event("0")]));
    expect(result.status).toBe("suspicious");
    expect(result.removed).toBe(0);
    expect(events.rows.size).toBe(12);
  });

  it("shows once an event two sources publish, and shows the other again when the first one goes", async () => {
    const { importer, events } = service();
    const fair = { title: "Fiera di San Giovanni", latitude: 44.14, longitude: 12.25 };
    const shown = async () => (await events.inBox()).map((row) => row.id);
    await importer.save(batch([event("town", fair)], "town"));
    await importer.save(batch([event("region", { ...fair, description: "With a description" }), event("other")], "region"));
    expect(await shown()).toEqual(["region:region", "region:other"]);

    await importer.save(batch([event("other")], "region"));
    expect(await shown()).toEqual(["town:town", "region:other"]);
  });

  it("accepts a source with no events", async () => {
    expect(await service().importer.save(batch([]))).toMatchObject({ status: "ok", received: 0 });
  });

  it("logs a source the importer could not read", async () => {
    const { importer, runs } = service();
    await importer.reportFailure("test-source", "503 after 3 retries");
    expect(runs.runs[0]).toMatchObject({ status: "failed", message: "503 after 3 retries" });
  });
});

describe("StoredEventProvider", () => {
  const cesena = { name: "Cesena", latitude: 44.1391, longitude: 12.2464 };
  const query = { location: cesena, radiusKm: 40, fromDay: "2026-12-13", toDay: "2026-12-14", language: "en" as const };

  it("keeps events within the radius, the nearest place of a group, in the visitor's language", async () => {
    const events = new MemoryEvents();
    await events.write(
      "test-source",
      ([
        event("near-1", { groupId: "g", latitude: 44.14, longitude: 12.25, translations: { en: { title: "Christmas", description: null, url: null, openingHours: null } } }),
        event("far-2", { groupId: "g", latitude: 44.3, longitude: 12.4 }),
        event("bologna", { latitude: 44.49, longitude: 11.34 }),
      ] satisfies ImportedEvent[]).map((imported) => ({ imported, contentHash: "x" })),
      new Date(),
    );
    const found = await new StoredEventProvider(events as unknown as StoredEventRepository).search(query);
    expect(found.map((e) => [e.id, e.title])).toEqual([["test-source:near-1", "Christmas"]]);
    expect(found[0].source).toEqual({ provider: "test-source", url: "https://example.com/near-1" });
  });
});
