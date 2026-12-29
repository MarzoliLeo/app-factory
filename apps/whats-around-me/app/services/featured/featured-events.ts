import { and, count, eq, gt, gte } from "drizzle-orm";

import type { EventListing } from "../../models/event-listing";
import { submissionEventId } from "../../models/event-submission";
import { canBeFeatured } from "../../models/featured";
import { FEATURED_DAYS, monthStart, PLAN_LIMITS, TRIAL_DAYS, type Plan } from "../../models/plan";
import type { Database } from "../database/database";
import { featuredEvent } from "../database/schema";
import type { EventSubmissions } from "../submissions/event-submissions";

const DAY_MS = 24 * 60 * 60 * 1000;
/** At most this many on top of a search: more, and the list would be an advertisement. */
const SHOWN_AT_ONCE = 2;

/** "waiting": it goes on top once the reviewer approves it. */
export type FeatureResult = "done" | "waiting" | "notAllowed" | "noneLeft";

/** The events their organisers put on top, with the golden frame (table "featured_event"). */
export class FeaturedEvents {
  constructor(
    private readonly db: Database,
    private readonly now: () => Date = () => new Date(),
    private readonly random: () => number = Math.random,
  ) {}

  /**
   * Puts the featured events of a search on top: the ones already in it, so they are in the area, days and filters
   * asked for. When there are more than two they take turns.
   */
  async putFirst(listings: EventListing[]): Promise<EventListing[]> {
    const ids = new Set((await this.active()).map(({ submissionId }) => submissionEventId(submissionId)));
    if (ids.size === 0) return listings;
    const found = listings.filter(({ id }) => ids.has(id));
    const chosen = found
      .map((event) => ({ event, turn: this.random() }))
      .sort((a, b) => a.turn - b.turn)
      .slice(0, SHOWN_AT_ONCE)
      .map(({ event }) => event);
    if (chosen.length === 0) return listings;
    return [...chosen.map((event) => ({ ...event, featured: true as const })), ...listings.filter((event) => !chosen.includes(event))];
  }

  /** The submissions of someone that are featured now. */
  async ofUser(userId: string): Promise<string[]> {
    return (await this.active()).filter((row) => row.userId === userId).map(({ submissionId }) => submissionId);
  }

  /** How many more the person can feature: this month, or in the trial. */
  async left(userId: string, plan: Plan): Promise<number> {
    const { featured } = PLAN_LIMITS[plan];
    if (featured === 0) return 0;
    const since = plan === "trial" ? new Date(this.now().getTime() - TRIAL_DAYS * DAY_MS) : monthStart(this.now());
    const [{ used }] = await this.db
      .select({ used: count() })
      .from(featuredEvent)
      .where(and(eq(featuredEvent.userId, userId), gte(featuredEvent.featuredAt, since)));
    return Math.max(0, featured - used);
  }

  /** Only the person's own events, not over. One still in review takes its place among the month's already. */
  async feature(userId: string, plan: Plan, submissionId: string, today: string, submissions: Pick<EventSubmissions, "find">): Promise<FeatureResult> {
    const submission = await submissions.find(userId, submissionId);
    if (!submission || !canBeFeatured(submission, today) || (await this.ofUser(userId)).includes(submissionId)) return "notAllowed";
    if ((await this.left(userId, plan)) === 0) return "noneLeft";
    const featuredAt = this.now();
    await this.db.insert(featuredEvent).values({ submissionId, userId, featuredAt, until: this.lastMoment() });
    return submission.publishedAt ? "done" : "waiting";
  }

  /**
   * The reviewer approved it. The first time it goes online its days on top start now, not when they were asked for. An
   * event the reviewer marks for adults leaves the top; if it never was there, it does not count among the month's.
   */
  async approved(submissionId: string, { firstTime, adultsOnly }: { firstTime: boolean; adultsOnly: boolean }): Promise<void> {
    if (firstTime && adultsOnly) return this.forget(submissionId);
    if (!firstTime && !adultsOnly) return;
    await this.db
      .update(featuredEvent)
      .set({ until: adultsOnly ? this.now() : this.lastMoment() })
      .where(and(eq(featuredEvent.submissionId, submissionId), gt(featuredEvent.until, this.now())));
  }

  /** It never went online: it does not count among the month's. */
  async forget(submissionId: string): Promise<void> {
    await this.db.delete(featuredEvent).where(eq(featuredEvent.submissionId, submissionId));
  }

  private lastMoment(): Date {
    return new Date(this.now().getTime() + FEATURED_DAYS * DAY_MS);
  }

  private active() {
    return this.db.select().from(featuredEvent).where(gte(featuredEvent.until, this.now()));
  }
}
