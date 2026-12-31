import { and, count, desc, eq, gt, isNotNull, isNull } from "drizzle-orm";

import type { Stars } from "../../models/event-review";
import type { Database } from "../database/database";
import { eventReview } from "../database/schema";
import type { ReviewInput } from "./review-input";

export type ReviewRow = typeof eventReview.$inferSelect;

/** Where a review goes: the subject, and the event it was written on. */
export interface ReviewedEvent {
  subject: string;
  eventId: string;
  eventTitle: string;
}

/** The most an open event shows. The summary counts them all. */
const MAX_SHOWN = 100;

/** The "event_review" table. Knows SQL, not the rules (EventReviewService). */
export class ReviewRepository {
  constructor(private readonly db: Database) {}

  /** The latest reviews of a subject, and how many there are for each number of stars. */
  async of(subject: string): Promise<{ latest: ReviewRow[]; counts: Map<number, number> }> {
    const about = eq(eventReview.subject, subject);
    const [latest, counts] = await this.db.batch([
      this.db.select().from(eventReview).where(about).orderBy(desc(eventReview.createdAt)).limit(MAX_SHOWN),
      this.db.select({ stars: eventReview.stars, count: count() }).from(eventReview).where(about).groupBy(eventReview.stars),
    ]);
    return { latest, counts: new Map(counts.map((row) => [row.stars, row.count])) };
  }

  /** Someone's reviews, the latest first. */
  ofUser(userId: string): Promise<ReviewRow[]> {
    return this.db.select().from(eventReview).where(eq(eventReview.userId, userId)).orderBy(desc(eventReview.createdAt));
  }

  /** One per person and subject: writing again replaces it, and what was reported about the old words no longer counts. */
  async write(userId: string, event: ReviewedEvent, input: ReviewInput & { authorName: string }, now: Date): Promise<void> {
    await this.db
      .insert(eventReview)
      .values({ id: crypto.randomUUID(), userId, ...event, ...input, createdAt: now })
      .onConflictDoUpdate({ target: [eventReview.subject, eventReview.userId], set: { ...event, ...input, createdAt: now, reportedAt: null } });
  }

  async removeOwn(userId: string, id: string): Promise<void> {
    await this.db.delete(eventReview).where(and(eq(eventReview.id, id), eq(eventReview.userId, userId)));
  }

  /** The first report counts: until the reviewer answers, the others add nothing. */
  async report(id: string, now: Date): Promise<void> {
    await this.db.update(eventReview).set({ reportedAt: now }).where(and(eq(eventReview.id, id), isNull(eventReview.reportedAt)));
  }

  reported(): Promise<ReviewRow[]> {
    return this.db.select().from(eventReview).where(isNotNull(eventReview.reportedAt)).orderBy(eventReview.reportedAt);
  }

  async reportedSince(moment: Date): Promise<number> {
    const [row] = await this.db.select({ reported: count() }).from(eventReview).where(gt(eventReview.reportedAt, moment));
    return row.reported;
  }

  /** The reviewer's answer: it stays as it is, or goes. */
  async keep(id: string): Promise<void> {
    await this.db.update(eventReview).set({ reportedAt: null }).where(eq(eventReview.id, id));
  }

  async remove(id: string): Promise<void> {
    await this.db.delete(eventReview).where(eq(eventReview.id, id));
  }
}

export function starsOf(row: ReviewRow): Stars {
  return row.stars as Stars;
}
