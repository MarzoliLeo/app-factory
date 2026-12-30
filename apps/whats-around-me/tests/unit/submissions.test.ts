import { beforeEach, describe, expect, it } from "vitest";

import type { SubmissionDetails } from "../../app/models/event-submission";
import { dayIn } from "../../app/models/time-zone";
import { user } from "../../app/services/database/schema";
import { IllustrationAssigner } from "../../app/services/illustrations/illustration-assigner";
import { DuplicateHider } from "../../app/services/import/duplicate-hider";
import { FeaturedEvents } from "../../app/services/featured/featured-events";
import { ImportRunRepository } from "../../app/services/import/import-run-repository";
import { StoredEventRepository } from "../../app/services/import/stored-event-repository";
import type { Email } from "../../app/services/mail/mailer";
import { EventSubmissions } from "../../app/services/submissions/event-submissions";
import { readJpeg, type Jpeg } from "../../app/services/submissions/jpeg";
import { PictureStore } from "../../app/services/submissions/picture-store";
import { Reviewers } from "../../app/services/submissions/reviewers";
import { parseSubmission } from "../../app/services/submissions/submission-input";
import { SubmissionNotifier } from "../../app/services/submissions/submission-notifier";
import { SubmissionPublisher } from "../../app/services/submissions/submission-publisher";
import { SubmissionRepository } from "../../app/services/submissions/submission-repository";
import { SubmissionReview } from "../../app/services/submissions/submission-review";
import { memoryDatabase, migratedSqlite } from "./memory-database";

const party: SubmissionDetails = {
  title: "Festa di fine anno",
  description: "Musica fino all'alba.",
  category: "celebration",
  firstDay: "2026-12-31",
  lastDay: "2026-12-31",
  startTime: "21:00",
  endTime: null,
  venueName: "Palax Arena",
  address: "Via Pomposa 1, Ferrara",
  latitude: 44.84,
  longitude: 11.62,
  admission: null,
  link: null,
  organiserName: "Madame",
  contact: "me@example.com",
  phone: null,
  poster: true,
};
/** The smallest file with a JPEG's beginning: 800 × 1000 pixels, upright like a poster (or turned, 1000 × 800). */
const jpegBytes = (upright = true) => new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 4, 0, 0, 0xff, 0xc0, 0, 11, 8, ...(upright ? [0x03, 0xe8, 0x03, 0x20] : [0x03, 0x20, 0x03, 0xe8]), 1, 1, 0x11, 0]);
const jpeg = (upright = true) => readJpeg(jpegBytes(upright)) as Jpeg;

/** Everything real on a database in memory, except the file storage and the emails. */
async function setUp() {
  const db = memoryDatabase(migratedSqlite());
  await db.insert(user).values([
    { id: "anna", name: "", email: "anna@example.com" },
    { id: "bruno", name: "", email: "bruno@example.com" },
  ]);
  const files = new Map<string, unknown>();
  const bucket = {
    put: async (key: string, bytes: unknown) => void files.set(key, bytes),
    delete: async (keys: string[]) => keys.forEach((key) => files.delete(key)),
  };
  const emails: Email[] = [];
  let clock = Date.parse("2026-12-21T10:00:00Z");
  const now = () => new Date((clock += 1000));
  const events = new StoredEventRepository(db);
  const repository = new SubmissionRepository(db);
  const pictures = new PictureStore(bucket as unknown as R2Bucket);
  const runs = new ImportRunRepository(db);
  const publisher = new SubmissionPublisher(events, new DuplicateHider(events), new IllustrationAssigner(events), runs, "https://app.example", () => {}, now);
  const background: Promise<void>[] = [];
  const featured = new FeaturedEvents(db, now);
  const notifier = new SubmissionNotifier({ send: async (email) => void emails.push(email) }, "https://app.example", (work) => void background.push(work));
  const settled = () => Promise.all(background);
  const review = new SubmissionReview(repository, pictures, publisher, notifier, featured, now);
  const submissions = new EventSubmissions(repository, pictures, publisher, now);
  const online = () => events.inBox({ south: 44, north: 45, west: 11, east: 12 }, "2026-12-21", "2027-02-21");
  const approveFirst = async () => {
    const [first] = await repository.waiting();
    return review.approve(first.id, first.submittedAt, first.details.adultsOnly ?? false);
  };
  return { submissions, review, featured, repository, notifier, events, runs, files, emails, online, approveFirst, settled };
}

let app: Awaited<ReturnType<typeof setUp>>;
beforeEach(async () => {
  app = await setUp();
});
const send = (details: Partial<SubmissionDetails> = {}, userId = "anna") => app.submissions.send(userId, { details: { ...party, ...details }, pictures: [jpeg()], locale: "it" }, 30);

describe("publishing an event", () => {
  it("is invisible until approved, then in the search with its organiser, poster and hours", async () => {
    expect(await send()).toBe("sent");
    expect(await app.online()).toEqual([]);

    expect(await app.approveFirst()).toBe("done");
    const [event] = await app.online();
    const [mine] = await app.submissions.list("anna");
    expect(event).toMatchObject({ id: `organiser:${mine.id}`, title: party.title, openingHours: "dalle 21:00", organiser: { name: "Madame", link: null, poster: true } });
    expect(event.image).toMatchObject({ url: `/event-pictures/${mine.pictures[0]?.key}`, width: 800, height: 1000 });
    expect(new URL(event.url).searchParams.get("event")).toBe(event.id);
    expect(mine.status).toBe("approved");
    expect(app.emails.map((email) => [email.to, email.subject])).toEqual([["anna@example.com", "Online: Festa di fine anno"]]);
    // What tells the search cache to read again.
    expect(await app.runs.latestChange()).not.toBeNull();
  });

  it("keeps the approved version online while a change waits, with its picture, then replaces both", async () => {
    await send();
    await app.approveFirst();
    const [{ id, pictures: [first] }] = await app.submissions.list("anna");
    await app.submissions.change("anna", id, { details: { ...party, title: "Festa rimandata" }, pictures: [jpeg()], locale: "it" });
    expect((await app.online())[0].title).toBe(party.title);
    expect(app.files.has(first!.key)).toBe(true);

    await app.approveFirst();
    expect((await app.online()).map((event) => event.title)).toEqual(["Festa rimandata"]);
    expect([...app.files.keys()]).toEqual([(await app.submissions.find("anna", id))?.pictures[0]?.key]);
  });

  it("is for adults only when its author or the reviewer says so, and the reviewer has the last word", async () => {
    await send({ adultsOnly: true });
    await app.approveFirst();
    const [event] = await app.online();
    expect(event.adultsOnly).toBe(true);
    expect(await app.events.isAdultsOnly(event.id)).toBe(true);

    await send({ adultsOnly: false }, "bruno");
    const [second] = await app.repository.waiting();
    await app.review.approve(second.id, second.submittedAt, true);
    expect((await app.online()).map(({ adultsOnly }) => adultsOnly)).toEqual([true, true]);
    expect((await app.submissions.find("bruno", second.id))?.details.adultsOnly).toBe(true);
  });

  it("goes on top once approved, if its author asked for it before, and not when it is for adults", async () => {
    const ask = async (title: string) => {
      const id = crypto.randomUUID();
      await app.submissions.send("anna", { details: { ...party, title }, pictures: [], locale: "it" }, 30, id);
      expect(await app.featured.feature("anna", "pro", id, "2026-12-21", app.submissions)).toBe("waiting");
      return id;
    };
    const party1 = await ask("Festa in piazza");
    const party2 = await ask("Festa per adulti");
    expect(await app.featured.left("anna", "pro")).toBe(18);

    await app.approveFirst();
    const [second] = await app.repository.waiting();
    await app.review.approve(second.id, second.submittedAt, true);
    expect(await app.featured.ofUser("anna")).toEqual([party1]);
    expect(await app.submissions.find("anna", party2)).toMatchObject({ status: "approved" });
    // The one that never was on top does not count.
    expect(await app.featured.left("anna", "pro")).toBe(19);
  });

  it("drops a waiting picture as soon as it is replaced", async () => {
    await send();
    const [{ id }] = await app.submissions.list("anna");
    await app.submissions.change("anna", id, { details: party, pictures: [jpeg()], locale: "it" });
    expect(app.files.size).toBe(1);
  });

  it("shows up to five photos, the cover first, in the order chosen, and keeps only those still there", async () => {
    await app.submissions.send("anna", { details: party, pictures: Array.from({ length: 6 }, () => jpeg(false)), locale: "it" }, 30);
    await app.approveFirst();
    const [{ id, pictures }] = await app.submissions.list("anna");
    expect(pictures).toHaveLength(5);
    const [online] = await app.online();
    expect([online.image, ...online.moreImages].map((image) => image?.url)).toEqual(pictures.map(({ key }) => `/event-pictures/${key}`));

    // The last becomes the cover, a new one comes second; a key of something else is ignored.
    await app.submissions.change("anna", id, { details: party, pictures: [pictures[4].key, jpeg(), "other/file.jpg", pictures[0].key], locale: "it" });
    const changed = await app.submissions.find("anna", id);
    expect(changed?.pictures.map(({ key }) => key)).toEqual([pictures[4].key, expect.any(String), pictures[0].key]);
    // Those of the version online stay until the new one is approved.
    expect(app.files.size).toBe(6);
    await app.approveFirst();
    expect([...app.files.keys()].sort()).toEqual(changed!.pictures.map(({ key }) => key).sort());
  });

  it("deletes everything: from the search, the picture and the submission", async () => {
    await send();
    await app.approveFirst();
    const [{ id }] = await app.submissions.list("anna");
    await app.submissions.remove("bruno", id);
    expect(await app.online()).toHaveLength(1);
    await app.submissions.remove("anna", id);
    expect([await app.online(), await app.submissions.list("anna"), app.files.size]).toEqual([[], [], 0]);
  });

  it("belongs to its author only", async () => {
    await send();
    const [{ id }] = await app.submissions.list("anna");
    expect(await app.submissions.find("bruno", id)).toBeNull();
    expect(await app.submissions.change("bruno", id, { details: party, pictures: [], locale: "it" })).toBe("notFound");
    expect(await app.submissions.list("bruno")).toEqual([]);
  });

  it("reads an upright picture as a poster and a wide one as a photo", async () => {
    await send();
    await app.submissions.send("bruno", { details: party, pictures: [jpeg(false)], locale: "it" }, 30);
    const posters = [...(await app.submissions.list("anna")), ...(await app.submissions.list("bruno"))].map((mine) => mine.details.poster);
    expect(posters).toEqual([true, false]);
  });

  it("goes online without a picture too, and one already sent can be taken away", async () => {
    expect(await app.submissions.send("anna", { details: party, pictures: [], locale: "it" }, 30)).toBe("sent");
    expect((await app.submissions.list("anna"))[0]).toMatchObject({ pictures: [], details: { poster: false } });
    await send({}, "bruno");
    const [{ id }] = await app.submissions.list("bruno");
    expect(await app.submissions.change("bruno", id, { details: party, pictures: [], locale: "it" })).toBe("sent");
    expect((await app.submissions.find("bruno", id))?.pictures).toEqual([]);
    expect(app.files.size).toBe(0);
  });

  it("stops at ten waiting events", async () => {
    for (let sent = 0; sent < 10; sent++) await send();
    expect(await send()).toBe("tooManyWaiting");
    expect(await send({}, "bruno")).toBe("sent");
    expect(app.files.size).toBe(11);
  });

  it("is shown instead of the same event from a source, which comes back when it is deleted", async () => {
    const imported = { sourceId: "1", groupId: null, title: party.title, description: "Dal sito", category: "celebration", firstDay: party.firstDay, lastDay: party.lastDay, days: [], openingHours: null, venueName: null, address: null, latitude: 44.84, longitude: 11.62, edition: null, suggestedCompany: [], image: { url: "https://x.example/a.jpg", width: null, height: null, credit: null, licence: null, licenceUrl: null }, url: "https://x.example/1", translations: {} } as const;
    await app.events.write("town", [{ imported: { ...imported, days: [], suggestedCompany: [] }, contentHash: "x" }]);
    await send({}, "anna");
    await app.approveFirst();
    const [{ id }] = await app.submissions.list("anna");
    expect((await app.online()).map((event) => event.id)).toEqual([`organiser:${id}`]);
    await app.submissions.remove("anna", id);
    expect((await app.online()).map((event) => event.id)).toEqual(["town:1"]);
  });

  it("is forgotten 30 days after it ended", async () => {
    await send();
    await app.submissions.removeOld("2027-01-30");
    expect(await app.submissions.list("anna")).toHaveLength(1);
    await app.submissions.removeOld("2027-01-31");
    expect([await app.submissions.list("anna"), app.files.size]).toEqual([[], 0]);
  });
});

describe("the review", () => {
  it("approves only the version that was read", async () => {
    await send();
    const [seen] = await app.review.waiting();
    await app.submissions.change("anna", seen.id, { details: { ...party, title: "Altro" }, pictures: [], locale: "it" });
    expect(await app.review.approve(seen.id, seen.submittedAt, false)).toBe("changed");
    expect(await app.review.reject(seen.id, seen.submittedAt, "No")).toBe("changed");
    expect([await app.online(), app.emails]).toEqual([[], []]);
  });

  it("sends back with a reason, by email too", async () => {
    await send();
    const [{ id, submittedAt }] = await app.review.waiting();
    await app.review.reject(id, submittedAt, "Manca il luogo");
    expect((await app.submissions.list("anna"))[0]).toMatchObject({ status: "rejected", rejectionReason: "Manca il luogo", publishedAt: null });
    expect(app.emails[0].text).toContain("Manca il luogo");
  });

  it("takes an event offline at once", async () => {
    await send();
    await app.approveFirst();
    const [{ id }] = await app.review.online();
    expect(await app.review.takeOffline(id, "Segnalato")).toBe("done");
    expect([await app.online(), await app.review.online()]).toEqual([[], []]);
    expect(await app.review.takeOffline(id, "Segnalato")).toBe("changed");
  });

  it("goes back to the queue when it cannot be put online", async () => {
    await send();
    app.events.write = async () => {
      throw new Error("database down");
    };
    await expect(app.approveFirst()).rejects.toThrow("database down");
    expect((await app.submissions.list("anna"))[0]).toMatchObject({ status: "pending", publishedAt: null });
    expect(app.emails).toEqual([]);
  });

  it("is announced at once when it is the only one of the last half hour", async () => {
    const at = new Date("2026-12-21T10:01:00Z");
    await send();
    app.notifier.arrived(party.title, ["leo@example.com"], app.repository, at);
    await send({}, "bruno");
    app.notifier.arrived(party.title, ["leo@example.com"], app.repository, at);
    await app.settled();
    expect(app.emails.map((email) => email.subject)).toEqual(["Nuovo evento da approvare: Festa di fine anno"]);
  });

  it("is summed up once an hour when more than one arrived", async () => {
    await send();
    await app.notifier.tellReviewers(["leo@example.com"], app.repository, new Date("2026-12-21T10:30:00Z"));
    await send({}, "bruno");
    await app.notifier.tellReviewers(["leo@example.com"], app.repository, new Date("2026-12-21T10:30:00Z"));
    await app.notifier.tellReviewers(["leo@example.com"], app.repository, new Date("2026-12-21T12:00:00Z"));
    expect(app.emails.map((email) => email.subject)).toEqual(["2 nuovi eventi da approvare"]);
  });

  it("is open only to the listed accounts", () => {
    const reviewers = new Reviewers(" Leo@Example.com, other@example.com");
    expect(reviewers.includes({ id: "1", email: "leo@example.com" })).toBe(true);
    expect(reviewers.includes({ id: "2", email: "anna@example.com" })).toBe(false);
    expect(new Reviewers(undefined).includes({ id: "3", email: "" })).toBe(false);
    expect(reviewers.includes(null)).toBe(false);
  });
});

describe("the form", () => {
  const today = dayIn(new Date("2026-12-21T10:00:00Z"), "Europe/Rome");
  const filled = { title: " Festa \n di fine anno ", description: "Musica fino all'alba.", category: "celebration", firstDay: "2026-12-31", address: "Via Pomposa 1, Ferrara", latitude: "44.84", longitude: "11.62", organiserName: "Madame", contact: "me@example.com", rights: "on" };
  const parse = (changes: Record<string, string> = {}) => {
    const form = new FormData();
    for (const [name, value] of Object.entries({ ...filled, ...changes })) form.set(name, value);
    const result = parseSubmission(form, today);
    return result.ok ? result.details : Object.keys(result.errors);
  };

  it("needs title, description, type, day, place, organiser and email", () => {
    const { poster: _poster, ...written } = party;
    expect(parse()).toEqual({ ...written, adultsOnly: false, startTime: null, venueName: null });
  });

  it("keeps an optional phone number", () => {
    expect(parse({ phone: "+41 79 123 45 67" })).toMatchObject({ phone: "+41 79 123 45 67" });
  });

  it("completes a link written without https and keeps the prices of a paid event", () => {
    expect(parse({ link: "www.example.com/tickets", admission: "paid", prices: "12 €" })).toMatchObject({ link: "https://www.example.com/tickets", admission: { kind: "paid", prices: "12 €" } });
    expect(parse({ admission: "free", prices: "12 €" })).toMatchObject({ admission: { kind: "free", prices: null } });
  });

  it.each([
    ["description", { description: " " }],
    ["contact", { contact: "079 123 45 67" }],
    ["phone", { phone: "chiamami" }],
    ["title", { title: "a" }],
    ["category", { category: "rave" }],
    ["firstDay", { firstDay: "2026-12-20" }],
    ["lastDay", { lastDay: "2026-12-30" }],
    ["address", { latitude: "" }],
    ["address", { longitude: "abc" }],
    ["link", { link: "javascript:alert(1)" }],
    ["rights", { rights: "" }],
  ])("points at %s", (field, changes) => {
    expect(parse(changes as Record<string, string>)).toEqual([field]);
  });

  it("accepts an event that already started and is still on", () => {
    expect(parse({ firstDay: "2026-12-10", lastDay: "2027-01-06" })).toMatchObject({ firstDay: "2026-12-10" });
  });
});

describe("readJpeg", () => {
  it("reads the size, and refuses anything that is not a JPEG", () => {
    expect(readJpeg(jpegBytes())).toMatchObject({ width: 800, height: 1000 });
    expect(readJpeg(new TextEncoder().encode("<svg onload=alert(1)>"))).toBeNull();
    expect(readJpeg(new Uint8Array([0xff, 0xd8, 0xff]))).toBeNull();
    expect(readJpeg(new Uint8Array(0))).toBeNull();
  });
});
