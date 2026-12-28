import { beforeEach, describe, expect, it } from "vitest";

import { closedListing, isAdult, isBirthDate } from "../../app/models/adults-only";
import type { EventListing } from "../../app/models/event-listing";
import { AgeCheck } from "../../app/services/auth/age-check";
import { user } from "../../app/services/database/schema";
import { memoryDatabase, migratedSqlite } from "./memory-database";

const today = "2026-12-22";

describe("age", () => {
  it.each([
    ["2008-12-22", true],
    ["2008-12-23", false],
    ["1990-01-01", true],
    // Born on 29 February: of age on 1 March, when the year has no 29th.
    ["2008-02-29", true],
  ])("born %s: adult %s", (birthDate, adult) => expect(isAdult(birthDate, today)).toBe(adult));

  it.each(["", "2026-02-30", "2027-01-01", "0026-01-01", null])("refuses %s as a birth date", (value) => {
    expect(isBirthDate(value, today)).toBe(false);
  });
});

describe("who may see the events for adults", () => {
  let ages: AgeCheck;
  beforeEach(async () => {
    const db = memoryDatabase(migratedSqlite());
    await db.insert(user).values({ id: "anna", name: "", email: "anna@example.com" });
    ages = new AgeCheck(db);
  });

  it("closes them to signed-out people, and to those whose age we do not know", async () => {
    expect(await ages.gateOf(null, today)).toBe("sign-in");
    expect(await ages.gateOf({ id: "anna" }, today)).toBe("birth-date");
  });

  it("opens them to an adult", async () => {
    await ages.setBirthDate("anna", "1990-05-01");
    expect(await ages.gateOf({ id: "anna" }, today)).toBeNull();
  });

  it("keeps the first date: trying again with another year changes nothing", async () => {
    await ages.setBirthDate("anna", "2012-05-01");
    await ages.setBirthDate("anna", "1990-05-01");
    expect(await ages.gateOf({ id: "anna" }, today)).toBe("minor");
  });
});

it("a closed event leaves the server without anything that says what or exactly where it is", () => {
  const event: EventListing = {
    id: "organiser:1",
    title: "Secret title",
    description: "Secret text",
    category: "music",
    firstDay: today,
    lastDay: today,
    days: [],
    openingHours: "Secret hours",
    venueName: "Secret venue",
    address: "Secret street 1",
    latitude: 46.00512,
    longitude: 8.95123,
    edition: null,
    suggestedCompany: [],
    admission: { kind: "paid", prices: "Secret prices" },
    image: { url: "/event-pictures/1/secret.jpg", width: 1, height: 1, credit: "Secret", licence: null, licenceUrl: null },
    source: { provider: "organiser", url: "https://secret.example" },
    organiser: { name: "Secret", link: "https://secret.example", poster: true },
    adultsOnly: true,
    distanceKm: 3.42,
    travel: { mode: "driving", minutes: 8 },
    nextDay: today,
    ongoing: false,
  };
  const closed = closedListing(event, "minor");
  expect(JSON.stringify(closed)).not.toMatch(/secret/i);
  expect(closed).toMatchObject({ ageGate: "minor", category: "music", nextDay: today, latitude: 46.01, longitude: 8.95, distanceKm: 3 });
  expect(closed.image?.url).not.toBe("/event-pictures/1/secret.jpg");
  // The search keeps its answer for everyone: the original must stay whole.
  expect(event.title).toBe("Secret title");
});
