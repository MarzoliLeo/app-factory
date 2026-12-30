import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";

import { PROMOTION_DAYS, PROMOTION_PEOPLE } from "../../app/models/promotion";
import { planStatusOf } from "../../app/services/billing/plan-status";
import { promoRedemption, subscription, user } from "../../app/services/database/schema";
import { LegalAcceptances } from "../../app/services/legal/legal-acceptances";
import { PlanRepository } from "../../app/services/plans/plan-repository";
import { PromoCodes } from "../../app/services/promotions/promo-codes";
import { memoryDatabase, migratedSqlite } from "./memory-database";

const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;
const START = new Date("2026-12-29T10:00:00Z");
const after = (ms: number) => new Date(START.getTime() + ms);
const HASH = createHash("sha256").update("INVENTEDCODE").digest("hex");

async function setUp(hash: string | undefined = HASH) {
  const sqlite = migratedSqlite();
  const db = memoryDatabase(sqlite);
  const person = (id: string) => ({ id, email: `${id}@example.com`, name: "", emailVerified: true });
  await db.insert(user).values([person("anna"), person("bruno")]);
  const plans = new PlanRepository(db);
  return { sqlite, db, plans, person, codes: new PromoCodes(db, plans, hash) };
}

describe("the promotional code", () => {
  it("gives a month of Pro, once, and ends by itself", async () => {
    const { codes, plans } = await setUp();
    expect(await codes.redeem("anna", " invented-code ", START)).toBe("done");
    expect(await plans.of("anna", after(DAY))).toBe("pro");
    expect(await plans.of("bruno", after(DAY))).toBe("free");
    expect(await codes.redeem("anna", "INVENTED CODE", after(DAY))).toBe("hasPro");
    const end = after(PROMOTION_DAYS * DAY);
    expect(await codes.until("anna", after(DAY))).toEqual(end);
    expect(planStatusOf(null, end, "Europe/Zurich")).toMatchObject({ plan: "pro", manageable: false, promoEndsOn: "2027-01-28" });

    expect(await plans.of("anna", end)).toBe("free");
    expect(await codes.until("anna", end)).toBeNull();
    expect(await codes.redeem("anna", "INVENTED CODE", end)).toBe("used");
  });

  it("cannot be guessed: five attempts, then a pause that also stops the right code", async () => {
    const { codes, plans } = await setUp();
    for (let attempt = 0; attempt < 5; attempt++) expect(await codes.redeem("anna", `GUESS${attempt}`, START)).toBe("wrong");
    expect(await codes.redeem("anna", "INVENTED CODE", START)).toBe("wait");
    expect(await plans.of("anna", START)).toBe("free");
    expect(await codes.redeem("bruno", "INVENTED CODE", START)).toBe("done");
    expect(await codes.redeem("anna", "INVENTED CODE", after(16 * MINUTE))).toBe("done");
  });

  it("does nothing without its secret, for who pays already, or once everyone it was for has used it", async () => {
    const closed = await setUp("");
    expect(await closed.codes.redeem("anna", "", START)).toBe("wrong");

    const { db, codes, person } = await setUp();
    await db.insert(subscription).values({ userId: "anna", customerId: "cus_anna", status: "active", locale: "it", timeZone: "UTC" });
    expect(await codes.redeem("anna", "INVENTED CODE", START)).toBe("hasPro");

    const others = Array.from({ length: PROMOTION_PEOPLE }, (_, index) => `person-${index}`);
    await db.insert(user).values(others.map(person));
    for (const userId of others) await db.insert(promoRedemption).values({ userId, redeemedAt: START, until: after(DAY) });
    expect(await codes.redeem("bruno", "INVENTED CODE", START)).toBe("finished");
  });
});

describe("the acceptance of the terms", () => {
  it("is written down each time with the version, the language and the moment, and stays when the account goes", async () => {
    const { sqlite, db } = await setUp();
    const acceptances = new LegalAcceptances(db);
    await acceptances.record("anna", "it", START);
    await acceptances.record("anna", "en", after(DAY));
    const rows = () => sqlite.prepare("SELECT version, locale, accepted_at FROM legal_acceptance ORDER BY accepted_at").all();
    expect(rows()).toMatchObject([
      { version: expect.stringMatching(/^\d{4}-\d\d-\d\d$/), locale: "it", accepted_at: START.getTime() },
      { locale: "en", accepted_at: after(DAY).getTime() },
    ]);
    sqlite.exec("PRAGMA foreign_keys = ON; DELETE FROM user WHERE id = 'anna'");
    expect(rows()).toHaveLength(2);
  });
});
