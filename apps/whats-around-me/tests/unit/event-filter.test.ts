import { describe, expect, it } from "vitest";

import { FILTER_KINDS, readFilter, withChoice, writeFilter, matchesFilter, type FilterChoice } from "../../app/models/event-filter";
import type { Event } from "../../app/models/event";
import type { EventListing } from "../../app/models/event-listing";
import { FindEventsUseCase } from "../../app/services/find-events-use-case";
import { readSearchRequest } from "../../app/services/search-request";
import { searchUrl } from "../../app/components/search/search-url";

type Facts = Pick<Event, "category" | "organiser" | "adultsOnly">;
const organiser = { name: "Circolo di prova", link: null, poster: false };
const concert: Facts = { category: "music" };
const privateConcert: Facts = { category: "music", organiser };
const adultsParty: Facts = { category: "celebration", organiser, adultsOnly: true };
const all = [concert, privateConcert, adultsParty];
const matching = (...choices: FilterChoice[]) => all.filter((event) => matchesFilter(event, choices));

describe("what the filter shows", () => {
  it("shows everything with no choice", () => expect(matching()).toEqual(all));
  it("shows any of the chosen types", () => expect(matching("music", "celebration")).toEqual(all));
  it("shows the events published by people", () => expect(matching("private")).toEqual([privateConcert, adultsParty]));
  it("shows the events for adults", () => expect(matching("adults")).toEqual([adultsParty]));
  it("treats private events as one more type", () => expect(matching("music", "private")).toEqual(all));
  it("narrows the chosen types to the events for adults", () => {
    expect(matching("music", "adults")).toEqual([]);
    expect(matching("private", "adults")).toEqual([adultsParty]);
  });
});

describe("choosing", () => {
  it("adds and removes a type", () => {
    expect(withChoice(["music"], "private", true)).toEqual(["music", "private"]);
    expect(withChoice(["music", "private"], "music", false)).toEqual(["private"]);
  });
  it("goes back to all when the last type is chosen, keeping the mark for adults", () => {
    const allButOne = FILTER_KINDS.filter((kind) => kind !== "private");
    expect(withChoice(allButOne, "private", true)).toEqual([]);
    expect(withChoice([...allButOne, "adults"], "private", true)).toEqual(["adults"]);
  });
});

describe("the filter in the address", () => {
  it("goes there and back, always in the same order", () => {
    const address = searchUrl({ place: { text: "Cesena" }, range: null, filter: ["adults", "music"] });
    expect(address).toBe("/?q=Cesena&kind=music%2Cadults");
    expect(readSearchRequest(new URL(address, "https://example.com"), "it", "2026-12-22").filter).toEqual(["music", "adults"]);
  });
  it("ignores unknown words", () => expect(readFilter("music,nothing,,music")).toEqual(["music"]));
  it("is left out when empty", () => expect(searchUrl({ place: null, range: null, filter: [] })).toBe("/"));
  it("writes nothing for no choice", () => expect(writeFilter([])).toBe(""));
});

it("filters before the limit of anonymous visitors: they get the first events that match", async () => {
  const listings = [...Array.from({ length: 12 }, (_, n) => ({ id: `fair-${n}`, category: "fair" })), { id: "concert", category: "music" }] as EventListing[];
  const useCase = new FindEventsUseCase(
    { search: async () => [{ name: "Cesena", latitude: 44.1, longitude: 12.2 }], reverse: async () => ({ name: "Cesena", latitude: 44.1, longitude: 12.2 }) },
    { findNear: async () => ({ listings, failedProviders: [] }) },
    { putFirst: async (events) => events },
  );
  const result = await useCase.execute({ kind: "text", text: "Cesena", language: "it" }, { from: "2026-12-22", to: "2026-12-31" }, { filter: ["music"], limit: 10 });
  expect(result).toMatchObject({ status: "found", visible: [{ id: "concert" }], hiddenCount: 0 });
});
