import { readdirSync, readFileSync } from "node:fs";
import { DatabaseSync, type SQLInputValue } from "node:sqlite";

import { createDatabase, type Database } from "../../app/services/database/database";

/** The real tables (every migration) in a database in memory. */
export function migratedSqlite(): DatabaseSync {
  const sqlite = new DatabaseSync(":memory:");
  for (const file of readdirSync("migrations").filter((name) => name.endsWith(".sql")).sort()) {
    sqlite.exec(readFileSync(`migrations/${file}`, "utf8"));
  }
  return sqlite;
}

/** The same database behind the part of Cloudflare's D1 interface that Drizzle uses: repositories run for real. */
export function memoryDatabase(sqlite: DatabaseSync): Database {
  const prepare = (query: string, values: SQLInputValue[] = []) => ({
    bind: (...bound: SQLInputValue[]) => prepare(query, bound),
    run: async () => ({ results: sqlite.prepare(query).all(...values) }),
    all: async () => ({ results: sqlite.prepare(query).all(...values) }),
    raw: async () => sqlite.prepare(query).all(...values).map((row) => Object.values(row)),
  });
  const batch = (statements: ReturnType<typeof prepare>[]) => Promise.all(statements.map((statement) => statement.all()));
  return createDatabase({ prepare, batch } as unknown as D1Database);
}
