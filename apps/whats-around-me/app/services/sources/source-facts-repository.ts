import { eq, gte, sql } from "drizzle-orm";

import type { Database } from "../database/database";
import type { SourceArea } from "../../models/data-source";
import { event, importRun, manualTask, sourceContact, sourceEngagement } from "../database/schema";

/** What the comparison needs of one event: no texts, only whether they are there. */
export interface EventFacts {
  id: string;
  source: string;
  category: string;
  firstDay: string;
  lastDay: string;
  latitude: number;
  longitude: number;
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

/** How many events a source gave on one day. */
export interface DailyFacts {
  source: string;
  /** YYYY-MM-DD, UTC. */
  day: string;
  received: number;
}

export interface ContactFacts {
  area: SourceArea;
  status: "to_write" | "sent" | "granted" | "refused";
  sites: number;
}

export interface ManualTaskFacts {
  id: string;
  title: string;
  nextDueOn: string | null;
}

export interface AllSourceFacts {
  events: EventFacts[];
  imports: ImportFacts[];
  engagement: EngagementFacts[];
}

/** Reads the tables the page of the sources is made from. */
export class SourceFactsRepository {
  constructor(private readonly db: Database) {}

  /** Engagement from `sinceDay` (YYYY-MM-DD) on; the import log is as long as DatabaseCleanup keeps it. */
  async read(sinceDay: string): Promise<AllSourceFacts> {
    const [events, imports, engagement] = await this.db.batch([
      this.eventsQuery(),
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

  /** Every event, without the import log and the engagement: enough to say which towns are covered. */
  async events(): Promise<EventFacts[]> {
    return this.eventsQuery();
  }

  /** The successful imports, day by day, for as long as the import log goes back. */
  async daily(): Promise<DailyFacts[]> {
    const day = sql<string>`date(${importRun.startedAt} / 1000, 'unixepoch')`;
    return this.db
      .select({ source: importRun.source, day: day.as("day"), received: sql<number>`max(${importRun.received})`.as("received") })
      .from(importRun)
      .where(eq(importRun.status, "ok"))
      .groupBy(importRun.source, day);
  }

  async contacts(): Promise<ContactFacts[]> {
    return this.db
      .select({ area: sourceContact.area, status: sourceContact.status, sites: sql<number>`count(*)`.as("sites") })
      .from(sourceContact)
      .groupBy(sourceContact.area, sourceContact.status);
  }

  async manualTasks(): Promise<ManualTaskFacts[]> {
    return this.db.select({ id: manualTask.id, title: manualTask.title, nextDueOn: manualTask.nextDueOn }).from(manualTask).orderBy(manualTask.nextDueOn);
  }

  private eventsQuery() {
    const present = (column: typeof event.openingHours | typeof event.description | typeof event.admission) => sql<number>`${column} is not null`.mapWith(Boolean);
    return this.db
      .select({
        id: event.id,
        source: event.source,
        category: event.category,
        firstDay: event.firstDay,
        lastDay: event.lastDay,
        latitude: event.latitude,
        longitude: event.longitude,
        venueName: event.venueName,
        address: event.address,
        duplicateOf: event.duplicateOf,
        hasTimes: present(event.openingHours).as("has_times"),
        hasDescription: present(event.description).as("has_description"),
        hasPrice: present(event.admission).as("has_price"),
      })
      .from(event);
  }
}
