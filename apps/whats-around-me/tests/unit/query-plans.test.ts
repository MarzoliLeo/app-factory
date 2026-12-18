import { readdirSync, readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";

import { describe, expect, it } from "vitest";

// The real migrations on a database in memory: asks SQLite how it would run the frequent queries. An index added for
// one query can make SQLite choose worse for another (it happened with the first index on duplicate_of).

const database = new DatabaseSync(":memory:");
for (const file of readdirSync("migrations").filter((name) => name.endsWith(".sql")).sort()) {
  database.exec(readFileSync(`migrations/${file}`, "utf8"));
}

const plan = (query: string) => database.prepare(`EXPLAIN QUERY PLAN ${query}`).all().map((row) => row.detail).join("; ");

describe("query plans of the event table", () => {
  it("a search reads only the area around the place", () => {
    const search = `SELECT * FROM event WHERE latitude BETWEEN 44 AND 45 AND longitude BETWEEN 11 AND 12
      AND last_day >= '2026-12-18' AND first_day <= '2027-02-18' AND duplicate_of IS NULL`;
    expect(plan(search)).toContain("USING INDEX event_position_idx");
  });

  it("an import reads only the events of its source", () => {
    expect(plan("SELECT id, content_hash FROM event WHERE source = 'x'")).toContain("USING INDEX event_source_idx");
  });

  it("deleting an event finds at once what was hidden behind it", () => {
    expect(plan("UPDATE event SET duplicate_of = NULL WHERE duplicate_of = 'x'")).toContain("event_duplicate_of_idx");
  });
});
