import { eq } from "drizzle-orm";

import type { Plan } from "../../models/plan";
import { planOf } from "../../models/subscription";
import type { Database } from "../database/database";
import { promoRedemption, subscription, user } from "../database/schema";

/** Which plan someone has now, from what they pay and from a promotional code: the one place that puts the two together. */
export class PlanRepository {
  constructor(private readonly db: Database) {}

  async of(userId: string, now: Date = new Date()): Promise<Plan> {
    const [row] = await this.db
      .select({ status: subscription.status, promoUntil: promoRedemption.until })
      .from(user)
      .leftJoin(subscription, eq(subscription.userId, user.id))
      .leftJoin(promoRedemption, eq(promoRedemption.userId, user.id))
      .where(eq(user.id, userId));
    const paid = planOf(row ?? null);
    return paid === "free" && row?.promoUntil && row.promoUntil > now ? "pro" : paid;
  }
}
