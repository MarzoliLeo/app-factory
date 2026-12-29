import { describe, expect, it } from "vitest";

import type { EventListing } from "../../app/models/event-listing";
import { inLanguage, neighboursOf, readTownPath, TOPICS, townPath } from "../../app/models/town-page";
import { findTown, TOWNS, type Town } from "../../app/models/towns";
import { TownEvents } from "../../app/services/towns/town-events";
import { Sitemap } from "../../app/services/towns/sitemap";
import { memoryDatabase, migratedSqlite } from "./memory-database";

const lugano = findTown("lugano") as Town;

describe("the addresses of the town pages", () => {
  it("are read back exactly as they are written, for every town, topic and language", () => {
    const addresses = new Set<string>();
    for (const town of TOWNS)
      for (const topic of TOPICS)
        for (const locale of ["it", "en"] as const) {
          addresses.add(townPath(locale, town, topic));
          expect(readTownPath(townPath(locale, town, topic))).toEqual({ locale, town, topic });
        }
    expect(addresses.size).toBe(TOWNS.length * TOPICS.length * 2);
  });

  it("are recognised also when the browser asks only for their data", () => expect(readTownPath("/it/lugano/oggi.data")).toMatchObject({ topic: "today" }));

  it("are nothing else", () => {
    for (const address of ["/", "/map", "/it", "/it/atlantide", "/it/lugano/music", "/en/lugano/musica", "/it/lugano/oggi/altro", "/de/lugano"]) expect(readTownPath(address)).toBeNull();
  });

  it("change language, and leave every other address alone", () => {
    expect(inLanguage("/it/lugano/mostre", "en")).toBe("/en/lugano/exhibitions");
    expect(inLanguage("/?q=Lugano", "en")).toBe("/?q=Lugano");
  });

  it("lead to the nearest towns", () => expect(neighboursOf({ ...lugano }, 3).map(({ slug }) => slug)).toEqual(["mendrisio", "chiasso", "bellinzona"]));
});

describe("the events of a town page", () => {
  const event = (id: string, more: object = {}) => ({ id, category: "music", latitude: 46.0, longitude: 8.95, source: { provider: "ticino-cultural-agenda" }, ...more }) as unknown as EventListing;
  const find = (listings: EventListing[], topic: Parameters<TownEvents["find"]>[1] = "all") =>
    new TownEvents({ findNear: async () => ({ listings, failedProviders: [] }) }, { putFirst: async (events) => events }).find(lugano, topic, { from: "2026-12-29", to: "2027-02-27" }, "it");

  it("are the ones in town, never for adults, ten at most", async () => {
    const found = await find([...Array.from({ length: 12 }, (_, n) => event(`${n}`)), event("milan", { latitude: 45.47, longitude: 9.19 }), event("adults", { adultsOnly: true })]);
    expect([found.total, found.events.length, found.worthShowing, found.categories]).toEqual([12, 10, true, ["music"]]);
  });

  it("follow the topic", async () => {
    const listings = [event("concert"), event("show", { category: "art" }), event("gift", { category: "art", admission: { kind: "free" } })];
    expect((await find(listings, "exhibitions")).events.map(({ id }) => id)).toEqual(["show", "gift"]);
    expect((await find(listings, "free")).events.map(({ id }) => id)).toEqual(["gift"]);
  });

  it("are not enough for Google when they are few, or all on Eventfrog's own site", async () => {
    expect((await find([event("1"), event("2")])).worthShowing).toBe(false);
    expect((await find(Array.from({ length: 9 }, (_, n) => event(`${n}`, { source: { provider: "eventfrog-switzerland" } })))).worthShowing).toBe(false);
  });
});

it("the sitemap lists only the towns with enough events, in both languages", async () => {
  const sqlite = migratedSqlite();
  const add = (id: number, source: string, latitude: number, longitude: number) =>
    sqlite.exec(`INSERT INTO event (id, source, title, category, first_day, last_day, days, latitude, longitude, suggested_company, url, translations, content_hash)
      VALUES ('${source}:${id}', '${source}', 'x', 'music', '2027-01-05', '2027-01-05', '[]', ${latitude}, ${longitude}, '[]', 'https://example.com', '{}', 'x')`);
  for (let n = 0; n < 5; n++) add(n, "ticino-cultural-agenda", 46.01, 8.96);
  for (let n = 0; n < 9; n++) add(n, "eventfrog", 45.81, 9.08);
  const xml = await new Sitemap(memoryDatabase(sqlite), "https://app.example").write("2026-12-29");
  expect([...xml.matchAll(/<loc>(.*?)<\/loc>/g)].map(([, address]) => address)).toEqual(["https://app.example/", "https://app.example/en/lugano", "https://app.example/it/lugano"]);
});
