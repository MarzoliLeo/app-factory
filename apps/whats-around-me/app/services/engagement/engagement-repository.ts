import { and, eq, ne, sql } from "drizzle-orm";

import type { EngagementAction } from "../../models/engagement";
import type { Database } from "../database/database";
import { event, eventSubmission, sourceEngagement } from "../database/schema";

/** The daily totals of "source_engagement", and those of each event published by people, for its author. */
export class EngagementRepository {
  constructor(private readonly db: Database) {}

  /** Adds one, in a single statement. The source is read from the event: an event we do not have counts for nothing. */
  async count(eventId: string, action: EngagementAction, day: string): Promise<void> {
    const one = (counted: EngagementAction) => sql<number>`${counted === action ? 1 : 0}`.as(counted);
    await this.db
      .insert(sourceEngagement)
      .select(
        this.db
          .select({ source: event.source, day: sql<string>`${day}`.as("day"), opened: one("opened"), saved: one("saved"), website: one("website"), directions: one("directions") })
          .from(event)
          .where(eq(event.id, eventId)),
      )
      .onConflictDoUpdate({ target: [sourceEngagement.source, sourceEngagement.day], set: { [action]: sql`${sourceEngagement[action]} + 1` } });
  }

  /** One more opening or saving of someone's own event. `visitorId`: the author's visits do not count. */
  async countForAuthor(submissionId: string, action: "opened" | "saved", visitorId: string | null): Promise<void> {
    const byOthers = visitorId ? ne(eventSubmission.userId, visitorId) : undefined;
    await this.db
      .update(eventSubmission)
      .set({ [action]: sql`${eventSubmission[action]} + 1` })
      .where(and(eq(eventSubmission.id, submissionId), byOthers));
  }
}
