import { describe, expect, it } from "vitest";

import type { EventCategory } from "../../app/models/event";
import { illustrationImage, illustrationsOf, isIllustration, type IllustrationKey } from "../../app/models/illustration";
import { IllustrationAssigner } from "../../app/services/illustrations/illustration-assigner";
import { pickIllustrations, type IllustratedEvent, type PlacedEvent } from "../../app/services/illustrations/illustration-picker";
import { StoredEventProvider } from "../../app/services/events/stored-event-provider";
import { StoredEventRepository, type IllustrationRow } from "../../app/services/import/stored-event-repository";
import { SavedEventRepository } from "../../app/services/saved/saved-event-repository";
import { memoryDatabase, migratedSqlite } from "./memory-database";

const BOLOGNA = { latitude: 44.4949, longitude: 11.3426 };
const RIMINI = { latitude: 44.0678, longitude: 12.5695 };

const placed = (id: string, category: EventCategory = "fair", at = BOLOGNA): PlacedEvent => ({ id, category, ...at });

describe("illustration catalogue", () => {
  it("lists every image of a type, extra series included, and accepts only those", () => {
    const fair = illustrationsOf("fair");
    expect(fair).toHaveLength(35);
    expect(fair[0]).toBe("fair/fair-01");
    expect(fair).toContain("fair/fiere-05");
    expect(illustrationsOf("food-festival")).toHaveLength(34);
    expect(isIllustration("fair/fair-30")).toBe(true);
    expect(isIllustration("fair/fair-31")).toBe(false);
    expect(isIllustration("../secrets")).toBe(false);
    expect(illustrationImage("fair/fair-01")).toMatchObject({ url: "/illustrations/fair/fair-01.webp", illustrative: true, width: 1536 });
  });
});

describe("pickIllustrations", () => {
  it("gives different images to events of the same type in the same place while there are enough", () => {
    const events = Array.from({ length: 35 }, (_, index) => placed(`src:${index}`));
    const chosen = pickIllustrations(events, []);
    expect(new Set(chosen.values()).size).toBe(35);
    expect([...chosen.values()].every((key) => key.startsWith("fair/"))).toBe(true);
  });

  it("chooses the same image for the same event every time", () => {
    const events = [placed("src:a"), placed("src:b"), placed("src:c", "music")];
    expect(pickIllustrations(events, [])).toEqual(pickIllustrations([...events].reverse(), []));
  });

  it("avoids the images already used nearby, and ignores those far away or of another type", () => {
    const nearby: IllustratedEvent[] = illustrationsOf("fair")
      .slice(0, 34)
      .map((illustration, index) => ({ ...placed(`old:${index}`), illustration }));
    const [only] = pickIllustrations([placed("src:new")], nearby).values();
    expect(only).toBe("fair/fiere-05");

    const farAway = nearby.map((event) => ({ ...event, ...RIMINI }));
    const otherType = nearby.map((event) => ({ ...event, category: "music" as const }));
    const free = pickIllustrations([placed("src:new")], [...farAway, ...otherType]);
    expect(free.get("src:new")).toBe(pickIllustrations([placed("src:new")], []).get("src:new"));
  });
});

class MemoryIllustrations {
  constructor(public rows: (IllustrationRow & { source: string; lastDay: string })[]) {}
  async illustrationsOf(source: string) {
    return this.rows.filter((row) => row.source === source);
  }
  async illustratedIn(_box: unknown, fromDay: string) {
    return this.rows.filter((row) => row.illustration !== null && row.lastDay >= fromDay);
  }
  async setIllustrations(chosen: Map<string, IllustrationKey>) {
    for (const [id, illustration] of chosen) this.rows.find((row) => row.id === id)!.illustration = illustration;
  }
}

describe("IllustrationAssigner", () => {
  const row = (id: string, illustration: string | null, overrides: Partial<IllustrationRow & { source: string; lastDay: string }> = {}) => ({
    id,
    source: "src",
    category: "fair" as EventCategory,
    ...BOLOGNA,
    lastDay: "2027-01-10",
    illustration,
    ...overrides,
  });

  it("gives an image to the events without one and to those whose type changed, and leaves the others alone", async () => {
    const table = new MemoryIllustrations([row("src:new", null), row("src:moved", "music/music-01"), row("src:kept", "fair/fair-07"), row("src:unknown", "fair/fair-99")]);
    const assigned = await new IllustrationAssigner(table, () => "2027-01-01").assignMissing("src");
    expect(assigned).toBe(3);
    const byId = new Map(table.rows.map((r) => [r.id, r.illustration]));
    expect(byId.get("src:kept")).toBe("fair/fair-07");
    for (const id of ["src:new", "src:moved", "src:unknown"]) {
      expect(isIllustration(byId.get(id)!)).toBe(true);
      expect(byId.get(id)).toMatch(/^fair\//);
      expect(byId.get(id)).not.toBe("fair/fair-07");
    }
    expect(await new IllustrationAssigner(table, () => "2027-01-01").assignMissing("src")).toBe(0);
  });

  it("lets an image used by an event that is over be used again", async () => {
    const used = illustrationsOf("fair").slice(0, 34);
    const over = used.map((illustration, index) => row(`other:${index}`, illustration, { source: "other", lastDay: "2026-12-01" }));
    const table = new MemoryIllustrations([...over, row("src:new", null)]);
    await new IllustrationAssigner(table, () => "2027-01-01").assignMissing("src");
    const chosen = table.rows.find((r) => r.id === "src:new")!.illustration;
    expect(chosen).toBe(pickIllustrations([placed("src:new")], []).get("src:new"));
  });
});

describe("the pictures people see", () => {
  const sourcePhoto = { url: "https://source.example/photo.jpg", width: 800, height: 600, credit: "Comune", licence: "CC BY-NC", licenceUrl: null };
  const imported = {
    sourceId: "1",
    groupId: null,
    title: "Fiera di Natale",
    description: null,
    category: "fair" as const,
    firstDay: "2027-01-05",
    lastDay: "2027-01-06",
    days: [],
    openingHours: null,
    venueName: null,
    address: null,
    ...BOLOGNA,
    edition: null,
    suggestedCompany: ["everyone" as const],
    image: sourcePhoto,
    url: "https://source.example/1",
    translations: {},
  };

  it("shows our illustrative image instead of the source's photo, in the search and in Salvati", async () => {
    const sqlite = migratedSqlite();
    const db = memoryDatabase(sqlite);
    const events = new StoredEventRepository(db);
    await events.write("src", [{ imported, contentHash: "h" }], new Date());
    await new IllustrationAssigner(events, () => "2027-01-01").assignMissing("src");

    const [found] = await new StoredEventProvider(events).search({ location: { name: "Bologna", ...BOLOGNA }, radiusKm: 5, fromDay: "2027-01-05", toDay: "2027-01-05", language: "it" });
    expect(found.image).toMatchObject({ illustrative: true, credit: null });
    expect(found.image!.url).toMatch(/^\/illustrations\/fair\/[a-z-]+-\d\d\.webp$/);

    // A copy saved before the illustrative images still holds the source's photo.
    sqlite.exec("insert into user (id, name, email) values ('u1', 'Leo', 'u1@example.com')");
    const saved = new SavedEventRepository(db);
    await saved.save("u1", { ...found, image: sourcePhoto }, "2027-01-05");
    const [copy] = await saved.list("u1");
    expect(copy.event.image).toEqual(found.image);
  });
});
