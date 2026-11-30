import { and, eq, lt } from "drizzle-orm";

import type { Database } from "./database";
import { rateLimit, session, user, verification } from "./schema";

const DAY_MS = 24 * 60 * 60 * 1000;
/** Time given to confirm the email before an unconfirmed sign-up is removed. */
const UNVERIFIED_GRACE_DAYS = 7;

/**
 * Removes data that has no further use, so the database holds only live information.
 * Runs once a day (Cron Trigger in wrangler.json → `scheduled` in server/worker.ts).
 */
export class DatabaseCleanup {
  constructor(private readonly db: Database) {}

  async run(now: Date = new Date()): Promise<void> {
    const oneDayAgo = new Date(now.getTime() - DAY_MS);
    const graceLimit = new Date(now.getTime() - UNVERIFIED_GRACE_DAYS * DAY_MS);

    await this.db.batch([
      // Devices that have not been used for a year.
      this.db.delete(session).where(lt(session.expiresAt, now)),
      // Email links and codes past their validity.
      this.db.delete(verification).where(lt(verification.expiresAt, now)),
      // Attempt counters only matter for the last minute: older ones are noise.
      this.db.delete(rateLimit).where(lt(rateLimit.lastRequest, oneDayAgo.getTime())),
      // Sign-ups never confirmed within a week (their accounts and sessions go with them, ON DELETE CASCADE).
      this.db.delete(user).where(and(eq(user.emailVerified, false), lt(user.createdAt, graceLimit))),
    ]);
  }
}
