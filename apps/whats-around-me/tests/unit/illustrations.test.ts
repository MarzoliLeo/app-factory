import { describe, expect, it } from "vitest";

import { EVENT_CATEGORIES, type EventCategory } from "../../app/models/event";
import { illustrationImage, IllustrationCatalogue, ILLUSTRATIONS, type IllustrationKey } from "../../app/models/illustration";
import { IllustrationAssigner } from "../../app/services/illustrations/illustration-assigner";
import { pickIllustrations, type IllustratedEvent, type PlacedEvent } from "../../app/services/illustrations/illustration-picker";
import { storedSourcePicture } from "../../app/models/source-picture";
import { StoredEventProvider } from "../../app/services/events/stored-event-provider";
import { StoredEventRepository, type IllustrationRow } from "../../app/services/import/stored-event-repository";
import { SavedEventRepository } from "../../app/services/saved/saved-event-repository";
import { memoryDatabase, migratedSqlite } from "./memory-database";

const BOLOGNA = { latitude: 44.4949, longitude: 11.3426 };
const RIMINI = { latitude: 44.0678, longitude: 12.5695 };

const placed = (id: string, category: EventCategory = "fair", at = BOLOGNA): PlacedEvent => ({ id, category, ...at });

const FAIR_IMAGES = 30;
/** A small catalogue of its own: one type has no images. */
const catalogue = new IllustrationCatalogue({ fair: FAIR_IMAGES, music: 30 });
const pick = (toAssign: PlacedEvent[], nearby: IllustratedEvent[]) => pickIllustrations(toAssign, nearby, catalogue);

describe("illustration catalogue", () => {
  it("lists the images of a type and accepts only those", () => {
    expect(catalogue.of("fair")).toHaveLength(FAIR_IMAGES);
    expect(catalogue.of("fair")[0]).toBe("fair/paper-01");
    expect(catalogue.of("sport")).toEqual([]);
    expect(catalogue.has("fair/paper-30")).toBe(true);
    expect(catalogue.has("fair/paper-31")).toBe(false);
    expect(catalogue.has("../secrets")).toBe(false);
    expect(catalogue.has(null)).toBe(false);
    expect(illustrationImage("fair/paper-01")).toMatchObject({ url: "/illustrations/fair/paper-01.webp", illustrative: true, width: 750 });
  });

  it("has images for every type of event", () => {
    for (const category of EVENT_CATEGORIES) expect(ILLUSTRATIONS.of(category).length).toBeGreaterThan(0);
  });

  it("no longer has the realistic scenes, which could be taken for photos of the event", () => {
    for (const scene of ["film/film-40", "celebration/luoghi-di-festa-18", "fair/fair-01"]) expect(ILLUSTRATIONS.has(scene)).toBe(false);
  });
});

describe("pickIllustrations", () => {
  it("gives different images to events of the same type in the same place while there are enough", () => {
    const events = Array.from({ length: FAIR_IMAGES }, (_, index) => placed(`src:${index}`));
    const chosen = pick(events, []);
    expect(new Set(chosen.values()).size).toBe(FAIR_IMAGES);
    expect([...chosen.values()].every((key) => key.startsWith("fair/"))).toBe(true);
  });

  it("gives none when the type has no images", () => {
    expect(pick([placed("src:a", "sport")], []).size).toBe(0);
  });

  it("chooses the same image for the same event every time", () => {
    const events = [placed("src:a"), placed("src:b"), placed("src:c", "music")];
    expect(pick(events, [])).toEqual(pick([...events].reverse(), []));
  });

  it("avoids the images already used nearby, and ignores those far away or of another type", () => {
    const nearby: IllustratedEvent[] = catalogue
      .of("fair")
      .slice(0, FAIR_IMAGES - 1)
      .map((illustration, index) => ({ ...placed(`old:${index}`), illustration }));
    const [only] = pick([placed("src:new")], nearby).values();
    expect(only).toBe("fair/paper-30");

    const farAway = nearby.map((event) => ({ ...event, ...RIMINI }));
    const otherType = nearby.map((event) => ({ ...event, category: "music" as const }));
    const free = pick([placed("src:new")], [...farAway, ...otherType]);
    expect(free.get("src:new")).toBe(pick([placed("src:new")], []).get("src:new"));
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
    const table = new MemoryIllustrations([row("src:new", null), row("src:moved", "music/paper-01"), row("src:kept", "fair/paper-07"), row("src:retired", "fair/fair-07")]);
    const assigned = await new IllustrationAssigner(table, () => "2027-01-01", catalogue).assignMissing("src");
    expect(assigned).toBe(3);
    const byId = new Map(table.rows.map((r) => [r.id, r.illustration]));
    expect(byId.get("src:kept")).toBe("fair/paper-07");
    for (const id of ["src:new", "src:moved", "src:retired"]) {
      expect(catalogue.has(byId.get(id)!)).toBe(true);
      expect(byId.get(id)).toMatch(/^fair\//);
      expect(byId.get(id)).not.toBe("fair/paper-07");
    }
    expect(await new IllustrationAssigner(table, () => "2027-01-01", catalogue).assignMissing("src")).toBe(0);
  });

  it("lets an image used by an event that is over be used again", async () => {
    const used = catalogue.of("fair").slice(0, FAIR_IMAGES - 1);
    const over = used.map((illustration, index) => row(`other:${index}`, illustration, { source: "other", lastDay: "2026-12-01" }));
    const table = new MemoryIllustrations([...over, row("src:new", null)]);
    await new IllustrationAssigner(table, () => "2027-01-01", catalogue).assignMissing("src");
    const chosen = table.rows.find((r) => r.id === "src:new")!.illustration;
    expect(chosen).toBe(pick([placed("src:new")], []).get("src:new"));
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

  const inBologna = { location: { name: "Bologna", ...BOLOGNA }, radiusKm: 5, fromDay: "2027-01-05", toDay: "2027-01-05", language: "it" as const };
  const ourCopy = { ...sourcePhoto, url: "https://whatsaroundme.app-factory.ch/source-pictures/src/0123456789abcdef0123456789abcdef.webp" };

  async function stored(image: typeof sourcePhoto | null, illustration: string | null = null) {
    const sqlite = migratedSqlite();
    const db = memoryDatabase(sqlite);
    const events = new StoredEventRepository(db);
    await events.write("src", [{ imported: { ...imported, image }, contentHash: "h" }]);
    if (illustration) await events.setIllustrations(new Map([["src:1", illustration as IllustrationKey]]));
    const [found] = await new StoredEventProvider(events).search(inBologna);
    return { sqlite, db, found };
  }

  it("shows the event's own photo when we keep a copy of it, with its author", async () => {
    const { found } = await stored(ourCopy);
    expect(found.image).toEqual({ ...ourCopy, url: "/source-pictures/src/0123456789abcdef0123456789abcdef.webp" });
  });

  it("never shows a photo that is only on the source's server, nor one of the old realistic scenes", async () => {
    expect((await stored(sourcePhoto, "fair/fair-07")).found.image).toBeNull();
  });

  it("shows in Salvati what the search shows, whatever the saved copy holds", async () => {
    const { sqlite, db, found } = await stored(ourCopy);
    sqlite.exec("insert into user (id, name, email) values ('u1', 'Leo', 'u1@example.com')");
    const saved = new SavedEventRepository(db);
    await saved.save("u1", { ...found, image: illustrationImage("fair/fair-07" as IllustrationKey) }, "2027-01-05", null);
    expect((await saved.list("u1"))[0].event.image).toEqual(found.image);
    // Over and gone from the search: our copy of the photo is deleted too.
    sqlite.exec("delete from event");
    expect((await saved.list("u1"))[0].event.image).toBeNull();
  });
});

describe("the address of our copies", () => {
  it("leads only to the pictures of the sources", () => {
    expect(storedSourcePicture("/source-pictures/eventfrog/0123456789abcdef0123456789abcdef.jpg")).toEqual({ key: "sources/eventfrog/0123456789abcdef0123456789abcdef.jpg", contentType: "image/jpeg" });
    for (const path of ["/source-pictures/eventfrog/secret.jpg", "/source-pictures/../0123456789abcdef0123456789abcdef.jpg", "/event-pictures/1/a.jpg"]) expect(storedSourcePicture(path)).toBeNull();
  });
});
