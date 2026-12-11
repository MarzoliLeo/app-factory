import { describe, expect, it } from "vitest";

import { daysWithin, firstDayWithin, isOnDay, type EventSchedule } from "../../app/models/event-schedule";

const range = { from: "2026-12-09", to: "2026-12-13" };
const exhibition: EventSchedule = { firstDay: "2026-11-28", lastDay: "2027-01-10", days: [] };
const sundays: EventSchedule = { firstDay: "2026-12-06", lastDay: "2026-12-20", days: ["2026-12-06", "2026-12-13", "2026-12-20"] };

describe("isOnDay", () => {
  it("counts every day of a continuous event", () => {
    expect(isOnDay(exhibition, "2026-12-13")).toBe(true);
    expect(isOnDay(exhibition, "2027-01-11")).toBe(false);
  });

  it("counts only the listed days of a scheduled event", () => {
    expect(isOnDay(sundays, "2026-12-13")).toBe(true);
    expect(isOnDay(sundays, "2026-12-12")).toBe(false);
  });
});

describe("firstDayWithin", () => {
  it("starts a running exhibition on the first day of the range", () => {
    expect(firstDayWithin(exhibition, range)).toBe("2026-12-09");
  });

  it("finds a listed day at the end of the range", () => {
    expect(firstDayWithin(sundays, range)).toBe("2026-12-13");
  });

  it("leaves out events not on in the range", () => {
    expect(firstDayWithin(sundays, { from: "2026-12-14", to: "2026-12-19" })).toBeNull();
  });
});

describe("daysWithin", () => {
  it("keeps only the listed days inside the range", () => {
    expect(daysWithin(sundays, range)).toEqual(["2026-12-13"]);
  });
});
