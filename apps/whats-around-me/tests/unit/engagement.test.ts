import { describe, expect, it } from "vitest";

import { parseEngagement } from "../../app/services/engagement/engagement-input";
import { EngagementRepository } from "../../app/services/engagement/engagement-repository";
import { memoryDatabase, migratedSqlite } from "./memory-database";

function setUp() {
  const sqlite = migratedSqlite();
  sqlite.exec(`INSERT INTO event (id, source, title, category, first_day, last_day, days, latitude, longitude, suggested_company, url, translations, content_hash)
    VALUES ('municipium-forli:1', 'municipium-forli', 'Concerto', 'music', '2026-12-24', '2026-12-24', '[]', 44.2, 12, '[]', 'https://example.com', '{}', 'x')`);
  return { sqlite, engagement: new EngagementRepository(memoryDatabase(sqlite)) };
}

describe("EngagementRepository", () => {
  it("adds up what people do with a source's events, day by day", async () => {
    const { sqlite, engagement } = setUp();
    await engagement.count("municipium-forli:1", "opened", "2026-12-22");
    await engagement.count("municipium-forli:1", "opened", "2026-12-22");
    await engagement.count("municipium-forli:1", "directions", "2026-12-22");
    await engagement.count("municipium-forli:1", "saved", "2026-12-23");
    expect(sqlite.prepare("SELECT * FROM source_engagement ORDER BY day").all().map((row) => ({ ...row }))).toEqual([
      { source: "municipium-forli", day: "2026-12-22", opened: 2, saved: 0, website: 0, directions: 1 },
      { source: "municipium-forli", day: "2026-12-23", opened: 0, saved: 1, website: 0, directions: 0 },
    ]);
  });

  it("counts nothing for an event we do not have", async () => {
    const { sqlite, engagement } = setUp();
    await engagement.count("invented:1", "opened", "2026-12-22");
    expect(sqlite.prepare("SELECT count(*) AS rows FROM source_engagement").get()).toMatchObject({ rows: 0 });
  });
});

describe("parseEngagement", () => {
  it("accepts only our own reports", () => {
    expect(parseEngagement('{"eventId":"a:1","action":"opened"}')).toEqual({ eventId: "a:1", action: "opened" });
    for (const body of ["", "no", "null", '{"eventId":"a:1","action":"deleted"}', `{"eventId":"${"x".repeat(2000)}","action":"opened"}`]) expect(parseEngagement(body)).toBeNull();
  });
});
