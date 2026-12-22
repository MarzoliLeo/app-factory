import { asc, sql } from "drizzle-orm";

import type { SourceArea } from "../../models/data-source";
import type { Database } from "../database/database";
import { areaCoverage } from "../database/schema";

export interface DayCoverage {
  area: SourceArea;
  /** YYYY-MM-DD, UTC. */
  day: string;
  coveredTowns: number;
  events: number;
}

/** The coverage of the past days (table "area_coverage"). */
export class CoverageHistoryRepository {
  constructor(private readonly db: Database) {}

  /** Saving a day again replaces it. */
  async save(days: DayCoverage[]): Promise<void> {
    await this.db
      .insert(areaCoverage)
      .values(days)
      .onConflictDoUpdate({
        target: [areaCoverage.area, areaCoverage.day],
        set: { coveredTowns: sql`excluded.covered_towns`, events: sql`excluded.events` },
      });
  }

  /** From the oldest day. */
  async all(): Promise<DayCoverage[]> {
    return this.db.select().from(areaCoverage).orderBy(asc(areaCoverage.day));
  }
}
