import { describe, expect, it } from "vitest";

import { sharedEventUrl } from "../../app/models/event-address";
import type { EventListing } from "../../app/models/event-listing";
import { FindEventsUseCase } from "../../app/services/find-events-use-case";

const listings = ["a", "b", "c", "d", "e"].map((id) => ({ id }) as EventListing);
const useCase = new FindEventsUseCase(
  { search: async () => [{ name: "Cesena", latitude: 44.1, longitude: 12.2 }], reverse: async () => ({ name: "", latitude: 0, longitude: 0 }) },
  { findNear: async () => ({ listings, failedProviders: [] }) } as never,
  { putFirst: async (events) => events },
);
const place = { kind: "text" as const, text: "Cesena", language: "it" as const };
const range = { from: "2026-12-21", to: "2027-02-21" };
const ids = async (sharedId: string | null) => {
  const result = await useCase.execute(place, range, { limit: 3, sharedId });
  if (result.status !== "found") throw new Error(result.status);
  return [result.visible.map((event) => event.id).join(""), result.hiddenCount];
};

describe("a shared event", () => {
  it("is visible also beyond the limit, in its place by date, taking the last place", async () => {
    expect(await ids("e")).toEqual(["abe", 2]);
  });

  it("changes nothing when it is already visible or no longer exists", async () => {
    expect(await ids("b")).toEqual(["abc", 2]);
    expect(await ids("gone")).toEqual(["abc", 2]);
    expect(await ids(null)).toEqual(["abc", 2]);
  });

  it("is shared as a link to this website, with the same search, also from the map", () => {
    const url = sharedEventUrl({ origin: "https://whatsaroundme.app-factory.ch", search: "?q=Bologna&from=2026-12-21" }, "municipium-cento:dj-set");
    expect(url).toBe("https://whatsaroundme.app-factory.ch/?q=Bologna&from=2026-12-21&event=municipium-cento%3Adj-set#event/municipium-cento%3Adj-set");
  });
});
