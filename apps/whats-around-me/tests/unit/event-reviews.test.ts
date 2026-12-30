import { beforeEach, describe, expect, it } from "vitest";

import { positiveFirst, reviewSubject, summaryOf, type EventReview, type Stars } from "../../app/models/event-review";
import { user } from "../../app/services/database/schema";
import type { StoredEventRow } from "../../app/services/import/stored-event-repository";
import { EventReviewService } from "../../app/services/reviews/event-review-service";
import { parseReview } from "../../app/services/reviews/review-input";
import { ReviewRepository } from "../../app/services/reviews/review-repository";
import { memoryDatabase, migratedSqlite } from "./memory-database";

const review = (stars: Stars, id = String(stars)): EventReview => ({ id, stars, text: null, authorName: "Marta", day: "2026-12-30" });
const starsOf = (reviews: { stars: number }[]) => reviews.map(({ stars }) => stars).join("");

describe("the order of the reviews", () => {
  it("puts one of the others after every three positive ones, the mildest first, and hides none", () => {
    const latestFirst = ([1, 5, 2, 4, 5, 3, 5, 5, 4, 5] as Stars[]).map((stars, index) => review(stars, String(index)));
    expect(starsOf(positiveFirst(latestFirst))).toBe("5453554251");
  });

  it("keeps the latest first among the positive ones, and shows the others when there is nothing else", () => {
    expect(positiveFirst([review(4, "new"), review(5, "old")]).map(({ id }) => id)).toEqual(["new", "old"]);
    expect(starsOf(positiveFirst([review(1), review(3), review(2)]))).toBe("321");
  });
});

describe("the summary", () => {
  it("counts every review the same", () => {
    const { count, average, byStars } = summaryOf(new Map([[5, 3], [1, 1]]));
    expect({ count, average }).toEqual({ count: 4, average: 4 });
    expect(byStars.map((row) => row.count)).toEqual([3, 0, 0, 0, 1]);
  });

  it("gives no average of one or two opinions", () => {
    expect(summaryOf(new Map([[1, 2]]))).toMatchObject({ count: 2, average: null });
  });
});

describe("what a review is about", () => {
  const at = (title: string, latitude = 44.1391, id = "a:1") => reviewSubject({ id, title, latitude, longitude: 12.2462 });

  it("is the same for the other dates and the next edition", () => {
    expect(at("43ª Fiera del Formaggio 2026")).toBe(at("Fiera del formaggio, 44ª edizione", 44.1409, "b:2"));
    expect(at("Perché no?")).toBe(at("PERCHE NO"));
  });

  it("differs elsewhere, for another title, and when the title says too little", () => {
    expect(at("Fiera del Formaggio")).not.toBe(at("Fiera del Formaggio", 44.3));
    expect(at("Fiera del Formaggio")).not.toBe(at("Fiera del Vino"));
    expect(at("Concerto")).toBe("a:1");
  });
});

describe("the form", () => {
  const form = (fields: Record<string, string>) => {
    const data = new FormData();
    for (const [name, value] of Object.entries({ stars: "5", text: "", authorName: "Marta", ...fields })) data.set(name, value);
    return parseReview(data);
  };

  it("needs only stars and a name", () => {
    expect(form({ authorName: "  Marta  B. " })).toEqual({ ok: true, review: { stars: 5, text: null, authorName: "Marta B." } });
    expect(form({ stars: "", authorName: "M" })).toEqual({ ok: false, errors: ["stars", "authorName"] });
    expect(form({ stars: "6" }).ok).toBe(false);
  });

  it.each(["Vedi https://example.com", "www.example.com", "scrivimi a me@example.com", "chiama +41 79 123 45 67"])("refuses contacts: %s", (text) => {
    expect(form({ text })).toEqual({ ok: false, errors: ["text"] });
  });

  it("accepts years, prices and times", () => {
    expect(form({ text: "Come nel 2025: 12 € alle 21:30, dal 12/12 al 14/12." }).ok).toBe(true);
  });
});

describe("writing a review", () => {
  const today = "2026-12-30";
  const event = { id: "town:1", title: "Fiera del Formaggio", firstDay: "2026-12-29", latitude: 44.139, longitude: 12.246, adultsOnly: false } as StoredEventRow;
  const five = { stars: 5 as const, text: "Bella", authorName: "Anna" };
  let events: StoredEventRow[];
  let saved: { event: never; subject: string | null } | null;
  let reviews: ReviewRepository;
  let service: EventReviewService;

  beforeEach(async () => {
    const db = memoryDatabase(migratedSqlite());
    await db.insert(user).values(["anna", "bruno", "carla"].map((id) => ({ id, name: "", email: `${id}@example.com` })));
    events = [event, { ...event, id: "organiser:s1" }, { ...event, id: "town:later", firstDay: "2027-01-02" }];
    saved = null;
    reviews = new ReviewRepository(db);
    const submissions = { find: async () => ({ userId: "anna" }) as never };
    service = new EventReviewService(reviews, { byIds: async ([id]) => events.filter((row) => row.id === id) }, { forReview: async () => saved }, submissions, () => new Date("2026-12-30T12:00:00Z"));
  });
  const write = async (eventId: string, userId: string, input = five) => service.write((await service.find(eventId, userId))!, userId, input, today);
  const read = async (eventId: string, userId: string | null) => service.of((await service.find(eventId, userId))!, userId, today);

  it("shows it to everyone, also on another date of the same event, and once per person", async () => {
    expect(await write("town:1", "anna")).toBeNull();
    expect(await write("town:1", "anna", { ...five, text: "Bellissima" })).toBeNull();
    const seen = await read("town:later", "bruno");
    expect(seen).toMatchObject({ summary: { count: 1 }, reviews: [{ text: "Bellissima", authorName: "Anna" }], mine: null, refusal: "notStarted" });
    expect(JSON.stringify(seen)).not.toContain("anna@");
    expect(await read("town:1", "anna")).toMatchObject({ reviews: [], mine: { text: "Bellissima" }, refusal: null, usualName: "Anna" });
  });

  it("refuses an event that has not started, and one's own", async () => {
    expect(await write("town:later", "bruno")).toBe("notStarted");
    expect(await write("organiser:s1", "anna")).toBe("ownEvent");
    expect(await write("organiser:s1", "bruno")).toBeNull();
  });

  it("can be written from Saved once the event has left the search", async () => {
    events = [];
    expect(await service.find("town:1", "bruno")).toBeNull();
    saved = { event: { title: "Cheese Fair", firstDay: "2026-12-29" } as never, subject: reviewSubject(event) };
    expect(await write("town:1", "bruno")).toBeNull();
    events = [event];
    expect((await read("town:1", null)).summary.count).toBe(1);
    expect((await service.writtenBy("bruno")).byEvent.get("town:1")).toMatchObject({ stars: 5 });
  });

  it("stays when reported until the reviewer answers, and only its author can delete it", async () => {
    await write("town:1", "anna");
    const [{ id }] = await reviews.ofUser("anna");
    await reviews.report(id, new Date("2026-12-30T12:00:00Z"));
    expect(await reviews.reportedSince(new Date("2026-12-30T11:30:00Z"))).toBe(1);
    expect((await read("town:1", null)).summary.count).toBe(1);
    await reviews.keep(id);
    expect(await reviews.reported()).toEqual([]);
    await reviews.removeOwn("bruno", id);
    expect(await reviews.ofUser("anna")).toHaveLength(1);
    await reviews.removeOwn("anna", id);
    expect(await reviews.ofUser("anna")).toEqual([]);
  });
});
