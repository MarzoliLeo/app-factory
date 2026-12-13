import { desc, gt, max, sql } from "drizzle-orm";

import type { Database } from "../database/database";
import { importRun } from "../database/schema";

export type ImportRunRow = typeof importRun.$inferSelect;
export type NewImportRun = typeof importRun.$inferInsert;

/** The log of importer runs ("import_run"): one row per run. */
export class ImportRunRepository {
  constructor(private readonly db: Database) {}

  async record(run: NewImportRun): Promise<void> {
    await this.db.insert(importRun).values(run);
  }

  /** When the last run that added, changed or removed events finished; null if none in the kept log. */
  async latestChange(): Promise<Date | null> {
    const [row] = await this.db
      .select({ at: max(importRun.finishedAt) })
      .from(importRun)
      .where(gt(sql`${importRun.added} + ${importRun.updated} + ${importRun.removed}`, 0));
    return row?.at ?? null;
  }

  /** The most recent run of every source that ever ran. */
  async latestPerSource(): Promise<ImportRunRow[]> {
    const latest = this.db
      .select({ source: importRun.source, startedAt: sql<number>`max(${importRun.startedAt})`.as("latest_started_at") })
      .from(importRun)
      .groupBy(importRun.source)
      .as("latest");
    const rows = await this.db
      .select({ run: importRun })
      .from(importRun)
      .innerJoin(latest, sql`${importRun.source} = ${latest.source} and ${importRun.startedAt} = ${latest.startedAt}`)
      .orderBy(desc(importRun.startedAt));
    return rows.map((row) => row.run);
  }
}
