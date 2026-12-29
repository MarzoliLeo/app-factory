import { and, count, eq, gt, sql } from "drizzle-orm";

import { normalisedCode, PROMOTION_DAYS, PROMOTION_PEOPLE, type RedeemResult } from "../../models/promotion";
import type { Database } from "../database/database";
import { promoRedemption, rateLimit } from "../database/schema";
import type { PlanRepository } from "../plans/plan-repository";

const DAY_MS = 24 * 60 * 60 * 1000;
const MAX_ATTEMPTS = 5;
const ATTEMPTS_WINDOW_MS = 15 * 60 * 1000;

/**
 * The promotional code: a free month of Pro, once per person. The code itself is written nowhere: the app only knows its
 * SHA-256 (the secret PROMO_CODE_HASH of the Worker), enough to recognise it and useless to find it out.
 */
export class PromoCodes {
  constructor(
    private readonly db: Database,
    private readonly plans: PlanRepository,
    /** Without it every code is wrong. */
    private readonly codeHash: string | undefined,
  ) {}

  async redeem(userId: string, typed: string, now: Date): Promise<RedeemResult> {
    if ((await this.attempts(userId, now)) > MAX_ATTEMPTS) return "wait";
    if (!this.codeHash || (await sha256(normalisedCode(typed))) !== this.codeHash) return "wrong";
    if ((await this.plans.of(userId, now)) !== "free") return "hasPro";
    const [mine] = await this.db.select().from(promoRedemption).where(eq(promoRedemption.userId, userId));
    if (mine) return "used";
    const [{ people }] = await this.db.select({ people: count() }).from(promoRedemption);
    if (people >= PROMOTION_PEOPLE) return "finished";
    // Two taps at once: the second changes nothing.
    await this.db.insert(promoRedemption).values({ userId, redeemedAt: now, until: new Date(now.getTime() + PROMOTION_DAYS * DAY_MS) }).onConflictDoNothing();
    return "done";
  }

  /** The end of someone's free month, null when there is none now. */
  async until(userId: string, now: Date): Promise<Date | null> {
    const [row] = await this.db.select().from(promoRedemption).where(and(eq(promoRedemption.userId, userId), gt(promoRedemption.until, now)));
    return row?.until ?? null;
  }

  /** Counts this attempt with the ones of the last minutes, in the same table as the sign-in attempts. */
  private async attempts(userId: string, now: Date): Promise<number> {
    const key = `promo-code:${userId}`;
    const recent = sql`${rateLimit.lastRequest} > ${now.getTime() - ATTEMPTS_WINDOW_MS}`;
    const [{ attempts }] = await this.db
      .insert(rateLimit)
      .values({ id: key, key, count: 1, lastRequest: now.getTime() })
      .onConflictDoUpdate({ target: rateLimit.id, set: { count: sql`case when ${recent} then ${rateLimit.count} + 1 else 1 end`, lastRequest: now.getTime() } })
      .returning({ attempts: rateLimit.count });
    return attempts;
  }
}

async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((byte) => byte.toString(16).padStart(2, "0")).join("");
}
