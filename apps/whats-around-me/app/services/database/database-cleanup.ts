import { and, eq, lt } from "drizzle-orm";

import type { Database } from "./database";
import { dayIn } from "../../models/time-zone";
import { event, eventReview, featuredEvent, importRun, rateLimit, searchedPlace, session, sourceEngagement, user, verification } from "./schema";

const DAY_MS = 24 * 60 * 60 * 1000;
/** Time given to confirm the email before an unconfirmed sign-up is removed. */
const UNVERIFIED_GRACE_DAYS = 7;
/**
 * The importer log is kept this long. Every source writes one row a day, so it stays tiny; a month is enough to see,
 * when an alert arrives, whether the problem is new or has been growing (fewer events each day, failures every Monday).
 */
const IMPORT_LOG_DAYS = 30;
/** Long enough for next year's edition to show them, and the one after to start with fresh ones. */
const REVIEW_DAYS = 730;
/** Thirteen months: a season can be compared with the one of the year before. */
const ENGAGEMENT_DAYS = 396;

/**
 * Removes data that has no further use, so the database holds only live information.
 * Runs once a day (Cron Trigger in wrangler.json → `scheduled` in server/worker.ts).
 */
export class DatabaseCleanup {
  constructor(private readonly db: Database) {}

  async run(now: Date = new Date()): Promise<void> {
    const oneDayAgo = new Date(now.getTime() - DAY_MS);
    const graceLimit = new Date(now.getTime() - UNVERIFIED_GRACE_DAYS * DAY_MS);
    const importLogLimit = new Date(now.getTime() - IMPORT_LOG_DAYS * DAY_MS);

    await this.db.batch([
      // Devices that have not been used for a year.
      this.db.delete(session).where(lt(session.expiresAt, now)),
      // Email links and codes past their validity.
      this.db.delete(verification).where(lt(verification.expiresAt, now)),
      // Attempt counters only matter for the last minute: older ones are noise.
      this.db.delete(rateLimit).where(lt(rateLimit.lastRequest, oneDayAgo.getTime())),
      // Sign-ups never confirmed within a week (their accounts and sessions go with them, ON DELETE CASCADE).
      this.db.delete(user).where(and(eq(user.emailVerified, false), lt(user.createdAt, graceLimit))),
      // Events that ended before yesterday. Yesterday's stay one more day: somewhere in the world it is still yesterday.
      // Usually the importer has already removed them (sources stop publishing past events): this is the safety net
      // for a source that keeps them, or an importer that stopped. Saved events are copies and are not touched.
      this.db.delete(event).where(lt(event.lastDay, dayIn(oneDayAgo, "UTC"))),
      // Places searched too long ago to count, and events no longer on top.
      this.db.delete(searchedPlace).where(lt(searchedPlace.searchedAt, oneDayAgo)),
      this.db.delete(featuredEvent).where(lt(featuredEvent.until, oneDayAgo)),
      this.db.delete(eventReview).where(lt(eventReview.createdAt, new Date(now.getTime() - REVIEW_DAYS * DAY_MS))),
      this.db.delete(importRun).where(lt(importRun.startedAt, importLogLimit)),
      this.db.delete(sourceEngagement).where(lt(sourceEngagement.day, dayIn(new Date(now.getTime() - ENGAGEMENT_DAYS * DAY_MS), "UTC"))),
    ]);
  }
}
