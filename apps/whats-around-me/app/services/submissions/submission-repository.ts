import { and, asc, count, desc, eq, gt, gte, isNotNull, lt, type SQL } from "drizzle-orm";

import type { Locale } from "../../i18n/messages";
import type { Submission, SubmissionDetails } from "../../models/event-submission";
import type { StoredPicture } from "../../models/stored-picture";
import type { Database } from "../database/database";
import { eventSubmission, user } from "../database/schema";

/** A submission with what the reviewer needs to answer its author. */
export interface ReviewedSubmission extends Submission {
  email: string;
  locale: Locale;
}

export interface SentVersion {
  details: SubmissionDetails;
  pictures: StoredPicture[];
  locale: Locale;
  submittedAt: Date;
}

type Values = Partial<typeof eventSubmission.$inferInsert>;

/** The "event_submission" table. Knows SQL, not the rules (EventSubmissions, SubmissionReview). */
export class SubmissionRepository {
  constructor(private readonly db: Database) {}

  async add(id: string, userId: string, sent: SentVersion): Promise<void> {
    await this.db.insert(eventSubmission).values({ id, userId, status: "pending", lastDay: sent.details.lastDay, createdAt: sent.submittedAt, ...sent });
  }

  /** A new version of the author's own submission, back to the reviewer. */
  async replace(id: string, sent: SentVersion): Promise<void> {
    await this.set(id, { ...sent, status: "pending", lastDay: sent.details.lastDay, rejectionReason: null });
  }

  async set(id: string, values: Values): Promise<void> {
    await this.db.update(eventSubmission).set(values).where(eq(eventSubmission.id, id));
  }

  async remove(id: string): Promise<void> {
    await this.db.delete(eventSubmission).where(eq(eventSubmission.id, id));
  }

  async find(id: string): Promise<Submission | null> {
    const [row] = await this.db.select().from(eventSubmission).where(eq(eventSubmission.id, id));
    return row ?? null;
  }

  /** Someone's submissions, the latest sent first. */
  async ofUser(userId: string): Promise<Submission[]> {
    return this.db.select().from(eventSubmission).where(eq(eventSubmission.userId, userId)).orderBy(desc(eventSubmission.submittedAt));
  }

  /** How many of someone's events wait for the reviewer. */
  waitingOf(userId: string): Promise<number> {
    return this.countWaiting(eq(eventSubmission.userId, userId));
  }

  /** How many events someone sent for the first time from the moment on. */
  async sentSince(userId: string, moment: Date): Promise<number> {
    const [{ sent }] = await this.db
      .select({ sent: count() })
      .from(eventSubmission)
      .where(and(eq(eventSubmission.userId, userId), gte(eventSubmission.createdAt, moment)));
    return sent;
  }

  /** How many events were sent after the moment and still wait. */
  waitingSince(moment: Date): Promise<number> {
    return this.countWaiting(gt(eventSubmission.submittedAt, moment));
  }

  /** Waiting for the reviewer, the first sent first. */
  waiting(): Promise<ReviewedSubmission[]> {
    return this.withAuthor(eq(eventSubmission.status, "pending"), asc(eventSubmission.submittedAt));
  }

  /** With a version online, the latest approved first. */
  online(): Promise<ReviewedSubmission[]> {
    return this.withAuthor(isNotNull(eventSubmission.publishedAt), desc(eventSubmission.publishedAt));
  }

  async findWithAuthor(id: string): Promise<ReviewedSubmission | null> {
    const [found] = await this.withAuthor(eq(eventSubmission.id, id), asc(eventSubmission.id));
    return found ?? null;
  }

  /** Records the reviewer's answer, only if the version is still the one they saw. False when it changed meanwhile. */
  async answer(id: string, seenAt: Date, answer: Values): Promise<boolean> {
    const changed = await this.db
      .update(eventSubmission)
      .set(answer)
      .where(and(eq(eventSubmission.id, id), eq(eventSubmission.status, "pending"), eq(eventSubmission.submittedAt, seenAt)))
      .returning({ id: eventSubmission.id });
    return changed.length > 0;
  }

  /** Submissions of events that ended before the day. */
  async endedBefore(day: string, limit: number): Promise<Submission[]> {
    return this.db.select().from(eventSubmission).where(lt(eventSubmission.lastDay, day)).limit(limit);
  }

  private async countWaiting(where: SQL): Promise<number> {
    const [row] = await this.db
      .select({ waiting: count() })
      .from(eventSubmission)
      .where(and(eq(eventSubmission.status, "pending"), where));
    return row.waiting;
  }

  private async withAuthor(where: SQL, order: SQL): Promise<ReviewedSubmission[]> {
    const rows = await this.db
      .select({ submission: eventSubmission, email: user.email })
      .from(eventSubmission)
      .innerJoin(user, eq(user.id, eventSubmission.userId))
      .where(where)
      .orderBy(order);
    return rows.map(({ submission, email }) => ({ ...submission, email }));
  }
}
