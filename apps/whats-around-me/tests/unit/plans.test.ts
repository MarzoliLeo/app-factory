import { describe, expect, it, vi } from "vitest";

import type { EventListing } from "../../app/models/event-listing";
import type { Submission } from "../../app/models/event-submission";
import { TRIAL_DAYS } from "../../app/models/plan";
import type { PaymentFact } from "../../app/models/payment-record";
import type { SubscriptionStatus } from "../../app/models/subscription";
import { Billing } from "../../app/services/billing/billing";
import type { CheckoutRequest, PaymentGateway, PaymentMessage, SubscriptionFacts } from "../../app/services/billing/payment-gateway";
import { PaymentLog } from "../../app/services/billing/payment-log";
import { planStatusOf } from "../../app/services/billing/plan-status";
import { SubscriptionRepository } from "../../app/services/billing/subscription-repository";
import { TrialNoticeSender } from "../../app/services/billing/trial-notice-sender";
import { DatabaseCleanup } from "../../app/services/database/database-cleanup";
import { user } from "../../app/services/database/schema";
import { EngagementRepository } from "../../app/services/engagement/engagement-repository";
import { FeaturedEvents } from "../../app/services/featured/featured-events";
import { FindEventsUseCase } from "../../app/services/find-events-use-case";
import { LegalAcceptances } from "../../app/services/legal/legal-acceptances";
import type { Email } from "../../app/services/mail/mailer";
import { AccountPlaces } from "../../app/services/search/allowance/account-places";
import { PlaceAllowance } from "../../app/services/search/allowance/place-allowance";
import { VisitorPlaces } from "../../app/services/search/allowance/visitor-places";
import { PlanRepository } from "../../app/services/plans/plan-repository";
import { memoryDatabase, migratedSqlite } from "./memory-database";

const HOUR = 60 * 60 * 1000;
const START = Date.parse("2026-12-29T10:00:00Z");
const anna = { id: "anna", email: "anna@example.com" };
const visitor = { locale: "it" as const, timeZone: "Europe/Zurich", origin: "https://app.example" };

async function database() {
  const sqlite = migratedSqlite();
  const db = memoryDatabase(sqlite);
  await db.insert(user).values([{ ...anna, name: "", emailVerified: true }, { id: "bruno", email: "bruno@example.com", name: "", emailVerified: true }]);
  return { sqlite, db };
}

describe("the places of a plan", () => {
  const lugano = { name: "Lugano, Ticino", latitude: 46.01, longitude: 8.96 };
  const nearLugano = { name: "Paradiso", latitude: 45.99, longitude: 8.95 };
  const como = { name: "Como", latitude: 45.81, longitude: 9.09 };
  const milan = { name: "Milano", latitude: 45.47, longitude: 9.19 };

  it("opens as many as the plan says, keeps them open for five hours, then makes room", async () => {
    const { sqlite, db } = await database();
    let now = START;
    // One request each time, as in the app.
    const allowance = () => new PlaceAllowance(new AccountPlaces(db, "anna"), 2, () => now);
    const search = async (place: typeof lugano) => {
      const request = allowance();
      const access = await request.check(place);
      if (access.open) await request.use(place);
      return access;
    };
    expect(await search(lugano)).toEqual({ open: true });
    now += HOUR;
    expect(await search(como)).toEqual({ open: true });
    expect(await search(nearLugano)).toEqual({ open: true });
    expect(await search(milan)).toEqual({
      open: false,
      secondsLeft: 4 * 60 * 60,
      places: [
        { name: "Lugano", latitude: 46.01, longitude: 8.96 },
        { name: "Como", latitude: 45.81, longitude: 9.09 },
      ],
    });
    // Someone else has their own places.
    expect(await new PlaceAllowance(new AccountPlaces(db, "bruno"), 1, () => now).check(milan)).toEqual({ open: true });

    now = START + 5 * HOUR;
    expect(await search(milan)).toEqual({ open: true });
    expect(sqlite.prepare("SELECT name FROM searched_place ORDER BY searched_at").all().map((row) => row.name)).toEqual(["Como", "Milano"]);
  });

  it("remembers the places of a visitor without an account in a cookie nobody can change", async () => {
    const first = new VisitorPlaces(null, "secret");
    await new PlaceAllowance(first, 1, () => START).use(lugano);
    const cookie = (first.setCookie as string).split(";")[0];
    const check = (header: string, secret = "secret") => new PlaceAllowance(new VisitorPlaces(header, secret), 1, () => START + HOUR).check(como);
    expect(await check(cookie)).toMatchObject({ open: false, secondsLeft: 4 * 60 * 60 });
    // Signed with another secret, or altered: as if it were not there.
    expect(await check(cookie, "other")).toEqual({ open: true });
    expect(await check("places=invented")).toEqual({ open: true });
  });

  it("a search beyond them stops, but a shared event still opens, alone", async () => {
    const listings = ["a", "b", "c"].map((id) => ({ id })) as EventListing[];
    const used: string[] = [];
    const useCase = new FindEventsUseCase({ search: async () => [como], reverse: async () => como }, { findNear: async () => ({ listings, failedProviders: [] }) }, { putFirst: async (events) => events });
    const closed = { check: async () => ({ open: false as const, secondsLeft: 5, places: [] }), use: async () => void used.push("place") };
    const search = (sharedId: string | null) => useCase.execute({ kind: "text", text: "Como", language: "it" }, { from: "2026-12-29", to: "2026-12-30" }, { limit: 40, allowance: closed, sharedId });
    expect(await search(null)).toEqual({ status: "no-places-left", secondsLeft: 5, places: [] });
    expect(await search("c")).toMatchObject({ status: "found", visible: [{ id: "c" }], hiddenCount: 2 });
    expect(used).toEqual([]);
  });
});

/** Stripe as the rules see it: one subscription, set by each test. */
class FakeStripe implements PaymentGateway {
  facts: SubscriptionFacts | null = null;
  fact: PaymentFact | null = null;
  readonly checkouts: CheckoutRequest[] = [];
  createCustomer = async (userId: string) => `cus_${userId}`;
  subscriptionOf = async () => this.facts;
  checkout = async (request: CheckoutRequest) => (this.checkouts.push(request), "https://stripe.example/pay");
  portal = async () => "https://stripe.example/portal";
  readMessage = async (body: string, signature: string): Promise<PaymentMessage> => {
    if (signature !== "signed") throw new Error("wrong signature");
    return { changedCustomerId: body || null, fact: this.fact };
  };
  now(status: SubscriptionStatus, more: Partial<SubscriptionFacts> = {}) {
    this.facts = { status, periodEndsAt: new Date(START + 7 * 24 * HOUR), endsAt: null, trialUsed: true, ...more };
  }
}

async function billing() {
  const { db, sqlite } = await database();
  const stripe = new FakeStripe();
  const subscriptions = new SubscriptionRepository(db);
  return { db, sqlite, stripe, subscriptions, plans: new PlanRepository(db), billing: new Billing(stripe, subscriptions, new PaymentLog(db)) };
}

describe("the subscription", () => {
  it("starts with the free trial, once per person", async () => {
    const { stripe, billing: app, plans } = await billing();
    expect(await app.subscribe(anna, visitor)).toBe("https://stripe.example/pay");
    expect(stripe.checkouts[0]).toMatchObject({ customerId: "cus_anna", trialDays: TRIAL_DAYS });
    // Opening the payment page gives nothing.
    expect(await plans.of("anna")).toBe("free");

    stripe.now("trialing");
    await app.refresh(anna);
    expect(await plans.of("anna")).toBe("trial");

    stripe.now("canceled");
    await app.receive("cus_anna", "signed");
    expect(await plans.of("anna")).toBe("free");
    await app.subscribe(anna, visitor);
    expect(stripe.checkouts[1].trialDays).toBe(0);
  });

  it("never starts a second one: whoever has it, or has something to settle, goes to manage it", async () => {
    const { stripe, billing: app } = await billing();
    for (const status of ["trialing", "active", "past_due", "unpaid", "paused"] as const) {
      stripe.now(status);
      expect(await app.subscribe(anna, visitor)).toBe("https://stripe.example/portal");
    }
    expect(stripe.checkouts).toEqual([]);
  });

  it("gives Pro only while Stripe says so", async () => {
    const { stripe, billing: app, plans } = await billing();
    await app.subscribe(anna, visitor);
    const seen: Record<string, string> = {};
    for (const status of ["incomplete", "trialing", "active", "past_due", "unpaid", "paused", "canceled", "incomplete_expired"] as const) {
      stripe.now(status);
      await app.receive("cus_anna", "signed");
      seen[status] = await plans.of("anna");
    }
    expect(seen).toEqual({ incomplete: "free", trialing: "trial", active: "pro", past_due: "pro", unpaid: "free", paused: "free", canceled: "free", incomplete_expired: "free" });
  });

  it("refuses messages that Stripe did not sign, and ignores people it does not know", async () => {
    const { stripe, billing: app, plans } = await billing();
    await app.subscribe(anna, visitor);
    stripe.now("active");
    const warned = vi.spyOn(console, "warn").mockImplementation(() => {});
    expect(await app.receive("cus_anna", "forged")).toBe(false);
    expect(warned).toHaveBeenCalledOnce();
    warned.mockRestore();
    expect(await plans.of("anna")).toBe("free");
    expect(await app.receive("cus_unknown", "signed")).toBe(true);
    expect(await app.receive("", "signed")).toBe(true);
  });

  it("keeps a register that a repeated message does not double and a deleted account does not empty", async () => {
    const { db, sqlite, stripe, billing: app } = await billing();
    await app.subscribe(anna, visitor);
    await new LegalAcceptances(db).record("anna", "it", new Date(START));
    const fact: PaymentFact = { id: "evt_1", kind: "paid", happenedAt: new Date(START), customerId: "cus_anna", reference: "R-1", amount: 2000, currency: "chf", live: false };
    stripe.fact = fact;
    await app.receive("", "signed");
    await app.receive("", "signed");
    stripe.fact = { ...fact, id: "evt_2", kind: "disputed", customerId: null };
    await app.receive("", "signed");
    sqlite.exec("PRAGMA foreign_keys = ON; DELETE FROM user WHERE id = 'anna'");
    expect(sqlite.prepare("SELECT id, kind, user_id, amount, live FROM payment_record ORDER BY id").all().map((row) => ({ ...row }))).toEqual([
      { id: "evt_1", kind: "paid", user_id: "anna", amount: 2000, live: 0 },
      { id: "evt_2", kind: "disputed", user_id: null, amount: 2000, live: 0 },
    ]);
    expect(sqlite.prepare("SELECT count(*) AS n FROM legal_acceptance").get()).toMatchObject({ n: 1 });
    expect(sqlite.prepare("SELECT count(*) AS n FROM subscription").get()).toMatchObject({ n: 0 });
  });

  it("asks Stripe again when a period ended and no message came", async () => {
    const { stripe, billing: app, plans } = await billing();
    await app.subscribe(anna, visitor);
    stripe.now("active", { periodEndsAt: new Date(START) });
    await app.refresh(anna);
    stripe.now("canceled");
    await app.refreshOverdue(new Date(START + HOUR));
    expect(await plans.of("anna")).toBe("pro");
    await app.refreshOverdue(new Date(START + 7 * HOUR));
    expect(await plans.of("anna")).toBe("free");
  });

  it("tells the account page where it stands, in the person's own days", () => {
    const late = new Date("2027-01-05T23:30:00Z");
    const facts = { periodEndsAt: late, endsAt: null, trialUsed: true };
    expect(planStatusOf(null, null, "Europe/Zurich")).toEqual({ plan: "free", manageable: false, problem: null, endsOn: null, periodEndsOn: null, promoEndsOn: null });
    expect(planStatusOf({ ...facts, status: "active" }, null, "Europe/Zurich")).toMatchObject({ plan: "pro", manageable: true, periodEndsOn: "2027-01-06" });
    expect(planStatusOf({ ...facts, status: "active", endsAt: late }, null, "America/New_York")).toMatchObject({ endsOn: "2027-01-05" });
    expect(planStatusOf({ ...facts, status: "past_due" }, null, "UTC")).toMatchObject({ plan: "pro", problem: "paymentFailed" });
    expect(planStatusOf({ ...facts, status: "unpaid" }, null, "UTC")).toMatchObject({ plan: "free", problem: "toSettle" });
  });

  it("writes once, three days before the first payment, unless the trial was cancelled", async () => {
    const { stripe, billing: app, subscriptions } = await billing();
    await app.subscribe(anna, visitor);
    stripe.now("trialing");
    await app.refresh(anna);
    const emails: Email[] = [];
    let works = false;
    const sender = new TrialNoticeSender(subscriptions, { send: async (email) => void (works ? emails.push(email) : Promise.reject(new Error("no post"))) }, "https://app.example");
    const run = (days: number) => sender.run(new Date(START + days * 24 * HOUR));
    works = true;
    await run(3.5);
    expect(emails).toEqual([]);
    stripe.now("trialing", { endsAt: new Date(START + 7 * 24 * HOUR) });
    await app.refresh(anna);
    await run(4.5);
    expect(emails).toEqual([]);
    stripe.now("trialing");
    await app.refresh(anna);
    await run(4.5);
    await run(5);
    expect(emails).toHaveLength(1);
    expect(emails[0]).toMatchObject({ to: anna.email, subject: "La prova di Pro finisce martedì 5 gennaio" });
    expect(emails[0].text).toContain("20 CHF al mese, IVA inclusa");
  });
});

describe("featured events", () => {
  const TODAY = "2026-12-29";
  const online = (id: string, details: object = {}) => ({ id, status: "approved", publishedAt: new Date(START), details: { lastDay: "2027-01-20", ...details } }) as Submission;
  const mine: Record<string, Submission> = {
    a: online("a"),
    b: online("b"),
    c: online("c"),
    past: online("past", { lastDay: "2026-12-28" }),
    adults: online("adults", { adultsOnly: true }),
    waiting: { ...online("waiting"), status: "pending", publishedAt: null },
    rejected: { ...online("rejected"), status: "rejected", publishedAt: null },
  };
  const submissions = { find: async (userId: string, id: string) => (userId === "anna" ? (mine[id] ?? null) : null) };

  it("are only the person's own, not sent back, not over, not for adults, and as many as the plan gives", async () => {
    const { db } = await database();
    const featured = new FeaturedEvents(db, () => new Date(START));
    const feature = (id: string, plan: "free" | "trial" | "pro", userId = "anna") => featured.feature(userId, plan, id, TODAY, submissions);
    for (const id of ["past", "adults", "rejected", "unknown"]) expect(await feature(id, "pro")).toBe("notAllowed");
    expect(await feature("a", "pro", "bruno")).toBe("notAllowed");
    expect(await feature("a", "free")).toBe("noneLeft");
    expect(await feature("a", "trial")).toBe("done");
    expect(await feature("a", "pro")).toBe("notAllowed");
    expect(await feature("b", "trial")).toBe("noneLeft");
    expect(await feature("b", "pro")).toBe("done");
    expect(await featured.left("anna", "pro")).toBe(18);
    // One still in review takes its place too, and gives it back if it never goes online.
    expect(await feature("waiting", "pro")).toBe("waiting");
    expect(await featured.left("anna", "pro")).toBe(17);
    await featured.forget("waiting");
    expect(await featured.left("anna", "pro")).toBe(18);
    // The month after, all of them again.
    expect(await new FeaturedEvents(db, () => new Date("2027-01-01T00:00:00Z")).left("anna", "pro")).toBe(20);
  });

  it("go on top of the searches they belong to, two at a time, until they expire", async () => {
    const { sqlite, db } = await database();
    let turn = 0;
    const at = (time: number) => new FeaturedEvents(db, () => new Date(time), () => [0.9, 0.1, 0.5][turn++ % 3]);
    for (const id of ["a", "b", "c"]) await at(START).feature("anna", "pro", id, TODAY, submissions);
    const found = ["x", "organiser:a", "y", "organiser:b", "organiser:c"].map((id) => ({ id })) as EventListing[];
    const order = async (time: number, listings = found) => (await at(time).putFirst(listings)).map(({ id, featured }) => (featured ? `*${id}` : id));
    expect(await order(START)).toEqual(["*organiser:b", "*organiser:c", "x", "organiser:a", "y"]);
    expect(await order(START, found.slice(0, 1))).toEqual(["x"]);
    const later = START + 31 * 24 * HOUR;
    expect(await order(later)).toEqual(found.map(({ id }) => id));
    await new DatabaseCleanup(db).run(new Date(later + 24 * HOUR));
    expect(sqlite.prepare("SELECT count(*) AS rows FROM featured_event").get()).toMatchObject({ rows: 0 });
  });
});

describe("the counts for the author", () => {
  it("add up other people's openings and saves, never the author's own", async () => {
    const { sqlite, db } = await database();
    sqlite.exec(`INSERT INTO event_submission (id, user_id, status, details, last_day, locale, submitted_at) VALUES ('s1', 'anna', 'approved', '{}', '2027-01-01', 'it', 0)`);
    const totals = new EngagementRepository(db);
    await totals.countForAuthor("s1", "opened", null);
    await totals.countForAuthor("s1", "opened", "bruno");
    await totals.countForAuthor("s1", "saved", "bruno");
    await totals.countForAuthor("s1", "opened", "anna");
    expect(sqlite.prepare("SELECT opened, saved FROM event_submission").get()).toMatchObject({ opened: 2, saved: 1 });
  });
});
