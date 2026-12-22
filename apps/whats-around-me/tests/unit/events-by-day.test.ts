import { expect, it } from "vitest";

import { eventsByDay } from "../../app/components/map/events-by-day";
import type { EventListing } from "../../app/models/event-listing";

it("lists the events at one spot under their day, soonest first, in the order given within a day", () => {
  const events = [
    ["a", "2026-12-24"],
    ["b", "2026-12-22"],
    ["c", "2026-12-24"],
  ].map(([id, nextDay]) => ({ id, nextDay }) as EventListing);
  expect(eventsByDay(events).map(({ day, events: onDay }) => [day, onDay.map(({ id }) => id).join("")])).toEqual([
    ["2026-12-22", "b"],
    ["2026-12-24", "ac"],
  ]);
});
