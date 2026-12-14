import { describe, expect, it } from "vitest";

import { weekdayOf } from "../../app/models/day-range";
import { dayIn, isTimeZone, momentAt } from "../../app/models/time-zone";

describe("isTimeZone", () => {
  it("accepts the names Cloudflare gives, refuses anything else", () => {
    expect(isTimeZone("Europe/Zurich")).toBe(true);
    expect(isTimeZone("America/New_York")).toBe(true);
    expect(isTimeZone("Mars/Base")).toBe(false);
    expect(isTimeZone("")).toBe(false);
    expect(isTimeZone(undefined)).toBe(false);
  });
});

describe("dayIn", () => {
  it("is already tomorrow in Zurich at 00:30, while UTC is still on today", () => {
    const moment = new Date("2026-12-14T23:30:00Z"); // 00:30 on the 15th in Zurich (UTC+1)
    expect(dayIn(moment, "Europe/Zurich")).toBe("2026-12-15");
    expect(dayIn(moment, "UTC")).toBe("2026-12-14");
    expect(dayIn(moment, "America/New_York")).toBe("2026-12-14");
  });

  it("follows summer time", () => {
    const moment = new Date("2026-07-14T22:30:00Z"); // 00:30 on the 15th in Zurich (UTC+2)
    expect(dayIn(moment, "Europe/Zurich")).toBe("2026-07-15");
  });
});

describe("momentAt", () => {
  it("finds the moment a local clock shows an hour, across the night the clocks move", () => {
    // 2026-03-29: clocks in Europe go from 02:00 to 03:00. At 07:00 the offset is already +2.
    expect(momentAt("2026-03-29", 7, "Europe/Rome").toISOString()).toBe("2026-03-29T05:00:00.000Z");
    // 2026-10-25: back from 03:00 to 02:00. At 07:00 the offset is +1 again.
    expect(momentAt("2026-10-25", 7, "Europe/Rome").toISOString()).toBe("2026-10-25T06:00:00.000Z");
    expect(momentAt("2026-12-14", 7, "Asia/Tokyo").toISOString()).toBe("2026-12-13T22:00:00.000Z");
  });
});

describe("weekdayOf", () => {
  it("reads the weekday from the day itself, not from a clock", () => {
    expect(weekdayOf("2026-12-14")).toBe(1); // Monday
    expect(weekdayOf("2026-12-13")).toBe(0); // Sunday
  });
});
