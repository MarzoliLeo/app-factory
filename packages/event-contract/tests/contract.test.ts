import { describe, expect, it } from "vitest";

import { CONTRACT_VERSION, importBatchSchema, type ImportedEvent } from "../src/index";

const valid: ImportedEvent = {
  sourceId: "4521",
  groupId: null,
  title: "Fiera del Formaggio",
  description: null,
  category: "food-festival",
  firstDay: "2026-12-08",
  lastDay: "2027-01-06",
  days: [],
  openingHours: null,
  venueName: null,
  address: null,
  latitude: 44.14,
  longitude: 12.25,
  edition: 51,
  suggestedCompany: ["everyone"],
  image: null,
  url: "https://example.com/event",
  translations: { en: { title: "Cheese Fair", description: null, url: null, openingHours: null } },
};

const batch = (events: unknown[], extra: object = {}) =>
  importBatchSchema.safeParse({ contractVersion: CONTRACT_VERSION, source: "emilia-romagna-tourism", events, ...extra });

describe("importBatchSchema", () => {
  it("accepts a valid batch", () => {
    expect(batch([valid]).success).toBe(true);
  });

  it("refuses a batch written for another contract version", () => {
    expect(batch([valid], { contractVersion: CONTRACT_VERSION + 1 }).success).toBe(false);
  });

  it("refuses source names that cannot be part of an id", () => {
    expect(batch([valid], { source: "Emilia Romagna" }).success).toBe(false);
  });

  it("refuses an event that ends before it starts, or with a date in another format", () => {
    expect(batch([{ ...valid, lastDay: "2026-12-01" }]).success).toBe(false);
    expect(batch([{ ...valid, firstDay: "08/12/2026" }]).success).toBe(false);
  });

  it("refuses pictures not served over https, and empty texts", () => {
    const image = { url: "http://example.com/a.jpg", width: null, height: null, credit: null, licence: null, licenceUrl: null };
    expect(batch([{ ...valid, image }]).success).toBe(false);
    expect(batch([{ ...valid, title: "   " }]).success).toBe(false);
  });
});
