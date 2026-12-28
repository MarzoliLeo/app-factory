import { describe, expect, it } from "vitest";

import { presetRange } from "../../app/components/search/date-presets";
import { addDays, defaultRange, isDay, normaliseRange } from "../../app/models/day-range";

const TODAY = "2026-12-09"; // a Wednesday

describe("isDay", () => {
  it("accepts real calendar days only", () => {
    expect(isDay("2026-12-09")).toBe(true);
    expect(isDay("2026-02-30")).toBe(false);
    expect(isDay("2026-13-45")).toBe(false);
    expect(isDay("2026-99-99")).toBe(false);
    expect(isDay("09/12/2026")).toBe(false);
    expect(isDay(null)).toBe(false);
  });
});

describe("addDays", () => {
  it("crosses months and years", () => {
    expect(addDays("2026-12-30", 3)).toBe("2027-01-02");
  });
});

describe("normaliseRange", () => {
  it("keeps a valid future range", () => {
    expect(normaliseRange("2026-12-12", "2026-12-14", TODAY)).toEqual({ from: "2026-12-12", to: "2026-12-14" });
  });

  it("moves past days to today", () => {
    expect(normaliseRange("2020-01-01", "2026-12-10", TODAY)).toEqual({ from: TODAY, to: "2026-12-10" });
  });

  it("uses the default window when the end is missing, invalid or before the start", () => {
    expect(normaliseRange(TODAY, "bad", TODAY)).toEqual(defaultRange(TODAY));
    expect(normaliseRange("2026-12-20", "2026-12-10", TODAY).to).toBe(addDays("2026-12-20", 60));
  });

  it("ignores impossible and too distant days instead of failing", () => {
    expect(normaliseRange("2026-13-45", "2027-99-01", TODAY)).toEqual(defaultRange(TODAY));
    expect(normaliseRange("9999-12-31", "9999-12-31", TODAY).from).toBe(TODAY);
  });

  it("never spans more than a year", () => {
    expect(normaliseRange(TODAY, "2030-01-01", TODAY).to).toBe(addDays(TODAY, 365));
  });
});

describe("presetRange", () => {
  it("today is a single day", () => {
    expect(presetRange("today", TODAY)).toEqual({ from: TODAY, to: TODAY });
  });

  it("this weekend on a weekday is the coming Saturday and Sunday", () => {
    expect(presetRange("weekend", TODAY)).toEqual({ from: "2026-12-12", to: "2026-12-13" });
  });

  it("this weekend on a Saturday starts today, on a Sunday is just today", () => {
    expect(presetRange("weekend", "2026-12-12")).toEqual({ from: "2026-12-12", to: "2026-12-13" });
    expect(presetRange("weekend", "2026-12-13")).toEqual({ from: "2026-12-13", to: "2026-12-13" });
  });
});
