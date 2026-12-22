import { gte, sql } from "drizzle-orm";

import type { Database } from "../database/database";
import { event, importRun, sourceEngagement } from "../database/schema";

/** What the comparison needs of one event: no texts, only whether they are there. */
export interface EventFacts {
  id: string;
  source: string;
  category: string;
  firstDay: string;
  venueName: string | null;
  address: string | null;
  duplicateOf: string | null;
  hasTimes: boolean;
  hasDescription: boolean;
  hasPrice: boolean;
}

export interface ImportFacts {
  source: string;
  runs: number;
  ok: number;
  /** New events, without the first import ever: that one brings the whole catalogue. */
  added: number;
  firstRunAt: number;
  lastNewAt: number | null;
}

export interface EngagementFacts {
  source: string;
  opened: number;
  actions: number;
}

export interface AllSourceFacts {
  events: EventFacts[];
  imports: ImportFacts[];
  engagement: EngagementFacts[];
}

/** Reads the three tables the comparison between sources is made from. */
export class SourceFactsRepository {
  constructor(private readonly db: Database) {}

  /** Engagement from `sinceDay` (YYYY-MM-DD) on; the import log is as long as DatabaseCleanup keeps it. */
  async read(sinceDay: string): Promise<AllSourceFacts> {
    const present = (column: typeof event.openingHours | typeof event.description | typeof event.admission) => sql<number>`${column} is not null`.mapWith(Boolean);
    const [events, imports, engagement] = await this.db.batch([
      this.db
        .select({
          id: event.id,
          source: event.source,
          category: event.category,
          firstDay: event.firstDay,
          venueName: event.venueName,
          address: event.address,
          duplicateOf: event.duplicateOf,
          hasTimes: present(event.openingHours).as("has_times"),
          hasDescription: present(event.description).as("has_description"),
          hasPrice: present(event.admission).as("has_price"),
        })
        .from(event),
      this.db
        .select({
          source: importRun.source,
          runs: sql<number>`count(*)`.as("runs"),
          ok: sql<number>`sum(${importRun.status} = 'ok')`.as("ok"),
          added: sql<number>`sum(case when ${importRun.added} < ${importRun.received} then ${importRun.added} else 0 end)`.as("added_later"),
          firstRunAt: sql<number>`min(${importRun.startedAt})`.as("first_run_at"),
          lastNewAt: sql<number | null>`max(case when ${importRun.added} > 0 then ${importRun.startedAt} end)`.as("last_new_at"),
        })
        .from(importRun)
        .groupBy(importRun.source),
      this.db
        .select({
          source: sourceEngagement.source,
          opened: sql<number>`sum(${sourceEngagement.opened})`.as("opened"),
          actions: sql<number>`sum(${sourceEngagement.saved} + ${sourceEngagement.website} + ${sourceEngagement.directions})`.as("actions"),
        })
        .from(sourceEngagement)
        .where(gte(sourceEngagement.day, sinceDay))
        .groupBy(sourceEngagement.source),
    ]);
    return { events, imports, engagement };
  }
}
