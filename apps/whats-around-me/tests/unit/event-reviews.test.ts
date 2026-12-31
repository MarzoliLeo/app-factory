import { beforeEach, describe, expect, it } from "vitest";

import { nickname } from "../../app/i18n/nicknames";
import { authorNumber, positiveFirst, reviewSubject, reviewPhotoUrl, summaryOf, type EventReview, type Stars } from "../../app/models/event-review";
import { user } from "../../app/services/database/schema";
import type { StoredEventRow } from "../../app/services/import/stored-event-repository";
import { EventReviewService } from "../../app/services/reviews/event-review-service";
import { PictureStore } from "../../app/services/pictures/picture-store";
import { parseReview, type ReviewInput } from "../../app/services/reviews/review-input";
import { ReviewRemoval } from "../../app/services/reviews/review-removal";
import { ReviewRepository } from "../../app/services/reviews/review-repository";
import { memoryDatabase, migratedSqlite } from "./memory-database";

const review = (stars: Stars, id = String(stars)): EventReview => ({ id, stars, text: null, photos: [], author: 1, day: "2026-12-30" });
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

  it("has an average from the first one, and none without any", () => {
    expect(summaryOf(new Map([[5, 1]]))).toMatchObject({ count: 1, average: 5 });
    expect(summaryOf(new Map([[5, 1], [4, 2]]))).toMatchObject({ average: 4.3 });
    expect(summaryOf(new Map())).toMatchObject({ count: 0, average: 0 });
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

describe("how a review is signed", () => {
  it("is a nickname, the same animal and mood in both languages, and always the same for a person", () => {
    expect(nickname(0, "it")).toEqual({ name: "Volpe curiosa 10", initials: "VC" });
    expect(nickname(0, "en")).toEqual({ name: "Curious Fox 10", initials: "CF" });
    expect(authorNumber("anna")).toBe(authorNumber("anna"));
    const names = new Set(Array.from({ length: 200 }, (_, n) => nickname(authorNumber(`person-${n}`), "it").name));
    expect(names.size).toBeGreaterThan(190);
    expect([...names].join()).not.toContain("undefined");
  });
});

describe("the form", () => {
  const form = (fields: Record<string, string>) => {
    const data = new FormData();
    for (const [name, value] of Object.entries({ stars: "5", text: "", ...fields })) data.set(name, value);
    return parseReview(data);
  };

  it("needs only stars", async () => {
    expect(await form({})).toEqual({ ok: true, review: { stars: 5, text: null, photos: [] } });
    expect(await form({ stars: "" })).toEqual({ ok: false, errors: ["stars"] });
    expect((await form({ stars: "6" })).ok).toBe(false);
  });

  it.each(["Vedi https://example.com", "www.example.com", "scrivimi a me@example.com", "chiama +41 79 123 45 67"])("refuses contacts: %s", async (text) => {
    expect(await form({ text })).toEqual({ ok: false, errors: ["text"] });
  });

  it("refuses a photo that is not one", async () => {
    const data = new FormData();
    data.set("stars", "5");
    data.append("pictureOrder", "new");
    data.append("picture", new File(["<svg onload=alert(1)>"], "photo.jpg", { type: "image/jpeg" }));
    expect(await parseReview(data)).toEqual({ ok: false, errors: ["photos"] });
  });

  it("accepts years, prices and times", async () => {
    expect((await form({ text: "Come nel 2025: 12 € alle 21:30, dal 12/12 al 14/12." })).ok).toBe(true);
  });
});

describe("writing a review", () => {
  const today = "2026-12-30";
  const event = { id: "town:1", title: "Fiera del Formaggio", firstDay: "2026-12-29", latitude: 44.139, longitude: 12.246, adultsOnly: false } as StoredEventRow;
  const five: ReviewInput = { stars: 5, text: "Bella", photos: [] };
  const photo = { bytes: new Uint8Array(1), width: 800, height: 600 };
  let events: StoredEventRow[];
  let saved: { event: never; subject: string | null } | null;
  let reviews: ReviewRepository;
  let service: EventReviewService;
  let removal: ReviewRemoval;
  let files: Set<string>;

  beforeEach(async () => {
    const db = memoryDatabase(migratedSqlite());
    await db.insert(user).values(["anna", "bruno", "carla"].map((id) => ({ id, name: "", email: `${id}@example.com` })));
    events = [event, { ...event, id: "organiser:s1" }, { ...event, id: "town:later", firstDay: "2027-01-02" }];
    saved = null;
    reviews = new ReviewRepository(db);
    const submissions = { find: async () => ({ userId: "anna" }) as never };
    files = new Set();
    const pictures = new PictureStore({ put: async (key: string) => void files.add(key), delete: async (keys: string[]) => keys.forEach((key) => files.delete(key)) } as unknown as R2Bucket);
    removal = new ReviewRemoval(reviews, pictures);
    service = new EventReviewService(reviews, { byIds: async ([id]) => events.filter((row) => row.id === id) }, { forReview: async () => saved }, submissions, pictures, () => new Date("2026-12-30T12:00:00Z"));
  });
  const account = (id: string) => ({ id, email: `${id}@example.com` });
  const keysOf = (review: { photos: { key: string }[] } | null | undefined) => review?.photos.map(({ key }) => key);
  const write = async (eventId: string, userId: string, input = five) => service.write((await service.find(eventId, userId))!, userId, input, today);
  const read = async (eventId: string, userId: string | null) => service.of((await service.find(eventId, userId))!, userId ? account(userId) : null, today);

  it("shows it to everyone, also on another date of the same event, and once per person", async () => {
    expect(await write("town:1", "anna")).toBeNull();
    expect(await write("town:1", "anna", { ...five, text: "Bellissima" })).toBeNull();
    const seen = await read("town:later", "bruno");
    expect(seen).toMatchObject({ summary: { count: 1 }, reviews: [{ text: "Bellissima", author: authorNumber("anna") }], mine: null, refusal: "notStarted" });
    expect(JSON.stringify(seen)).not.toContain('"anna');
    expect(await read("town:1", "anna")).toMatchObject({ reviews: [], mine: { text: "Bellissima" }, refusal: null, author: authorNumber("anna") });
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
    expect((await service.writtenBy("bruno")).get("town:1")).toMatchObject({ stars: 5 });
  });

  it("stays when reported until the reviewer answers, and only its author can delete it", async () => {
    await write("town:1", "anna");
    const [{ id }] = await reviews.ofUser("anna");
    await reviews.report(id, new Date("2026-12-30T12:00:00Z"));
    expect(await reviews.reportedSince(new Date("2026-12-30T11:30:00Z"))).toBe(1);
    expect((await read("town:1", null)).summary.count).toBe(1);
    await reviews.keep(id);
    expect(await reviews.reported()).toEqual([]);
    await removal.byAuthor("bruno", id);
    expect(await reviews.ofUser("anna")).toHaveLength(1);
    await removal.byAuthor("anna", id);
    expect(await reviews.ofUser("anna")).toEqual([]);
  });

  it("keeps the photos chosen, at one address each, and drops the others", async () => {
    await write("town:1", "anna", { ...five, photos: [photo, photo] });
    const [first, second] = keysOf((await read("town:1", "anna")).mine)!;
    expect(first).toMatch(/^reviews\/[\w-]+\/[\w-]+\.jpg$/);
    expect(reviewPhotoUrl({ key: first, width: 1, height: 1 })).toBe(`/review-photos/${first.slice("reviews/".length)}`);
    await write("town:1", "anna", { ...five, photos: [second, photo, "reviews/other/file.jpg"] });
    const after = keysOf((await read("town:1", "bruno")).reviews[0])!;
    expect(after).toEqual([second, expect.any(String)]);
    expect([...files].sort()).toEqual([...after].sort());
  });

  it("hides the photos of a reported one from the others, not its words, until the reviewer answers", async () => {
    await write("town:1", "anna", { ...five, photos: [photo] });
    const [{ id }] = await reviews.ofUser("anna");
    await reviews.report(id, new Date("2026-12-30T12:00:00Z"));
    expect((await read("town:1", "bruno")).reviews).toMatchObject([{ text: "Bella", photos: [] }]);
    expect((await read("town:1", "anna")).mine?.photos).toHaveLength(1);
    await reviews.keep(id);
    expect((await read("town:1", "bruno")).reviews[0].photos).toHaveLength(1);
  });

  it("goes with its photos: deleted by its author, by the reviewer, or after two years", async () => {
    const away = [
      (id: string) => removal.byAuthor("anna", id),
      (id: string) => removal.byReviewer(id),
      () => removal.ofOldOnes(new Date("2029-01-01T00:00:00Z")),
    ];
    for (const remove of away) {
      await write("town:1", "anna", { ...five, photos: [photo] });
      await removal.byAuthor("bruno", (await reviews.ofUser("anna"))[0].id);
      await removal.ofOldOnes(new Date("2028-12-01T00:00:00Z"));
      expect(files.size).toBe(1);
      await remove((await reviews.ofUser("anna"))[0].id);
      expect(files.size).toBe(0);
      expect(await reviews.ofUser("anna")).toEqual([]);
    }
  });

  it("takes no photos on an event for adults", async () => {
    events = [{ ...event, adultsOnly: true }];
    await write("town:1", "anna", { ...five, photos: [photo] });
    expect(files.size).toBe(0);
  });
});
