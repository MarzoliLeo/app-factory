import { describe, expect, it, vi } from "vitest";

import { contentOf, isWhole, outlineOf, type EventContent, type EventListing } from "../../app/models/event-listing";
import { closedContent } from "../../app/models/adults-only";
import { EventContents } from "../../app/services/search/event-contents";

const content = (id: string) => ({ description: `Text of ${id}` }) as EventContent;
const settle = () => new Promise((resolve) => setTimeout(resolve, 0));

describe("EventContents", () => {
  it("asks together for what is wanted together, sixty at a time, and never twice", async () => {
    const fetch = vi.fn(async (ids: string[]) => Object.fromEntries(ids.map((id) => [id, content(id)])));
    const contents = new EventContents(fetch);
    const ids = Array.from({ length: 70 }, (_, index) => `e${index}`);
    contents.want(ids.slice(0, 40));
    contents.want(ids);
    await settle();
    contents.want(ids);
    await settle();
    expect(fetch.mock.calls.map(([asked]) => asked.length)).toEqual([60, 10]);
    expect(contents.get("e69")).toEqual(content("e69"));
  });

  it("knows the events that no longer exist", async () => {
    const contents = new EventContents(async () => ({}));
    expect(contents.get("gone")).toBeUndefined();
    contents.want(["gone"]);
    await settle();
    expect(contents.get("gone")).toBeNull();
  });

  it("can ask again after a failure, and says when", async () => {
    let online = false;
    const contents = new EventContents(async (ids) => {
      if (!online) throw new Error("offline");
      return { [ids[0]!]: content("a") };
    }, 0);
    const changed = vi.fn(() => contents.want(["a"]));
    contents.subscribe(changed);
    contents.want(["a"]);
    online = true;
    await vi.waitFor(() => expect(contents.get("a")).toEqual(content("a")));
    expect(changed).toHaveBeenCalled();
  });

  it("forgets everything, also what was on its way", async () => {
    let answer = (_contents: Record<string, EventContent>) => {};
    const contents = new EventContents(() => new Promise((resolve) => (answer = resolve)));
    contents.want(["a"]);
    await settle();
    contents.clear();
    answer({ a: content("a") });
    await settle();
    expect(contents.get("a")).toBeUndefined();
  });
});

describe("an event in two parts", () => {
  const event = {
    id: "a", title: "Concerto", description: "Testo", category: "music", firstDay: "2026-12-24", lastDay: "2026-12-24", days: [], openingHours: "21:00", venueName: "Teatro", address: "Cesena",
    latitude: 44.1, longitude: 12.2, edition: null, suggestedCompany: [], admission: null, image: null, source: { provider: "e2e", url: "https://example.com" }, organiser: null,
    distanceKm: 3, travel: { mode: "driving", minutes: 5 }, nextDay: "2026-12-24", ongoing: false,
  } satisfies EventListing;

  it("is the same event once put together", () => {
    expect({ ...outlineOf(event), ...contentOf(event) }).toEqual(event);
    expect([isWhole(event), isWhole(outlineOf(event))]).toEqual([true, false]);
  });

  it("closed to those under 18, says nothing of it", () => {
    expect(JSON.stringify(closedContent({ ...event, adultsOnly: true }))).not.toMatch(/Testo|Teatro|Cesena|example\.com|21:00/);
  });
});
