import { and, eq, gt, inArray, isNull, lt, lte } from "drizzle-orm";

import type { Locale } from "../../i18n/messages";
import type { Plan } from "../../models/plan";
import { planOf, type Subscription } from "../../models/subscription";
import type { Database } from "../database/database";
import { subscription, user } from "../database/schema";
import type { SubscriptionFacts } from "./payment-gateway";

export interface StoredSubscription extends Subscription {
  userId: string;
  customerId: string;
  locale: Locale;
  timeZone: string;
}

/** A trial about to become a paid month. */
export interface EndingTrial extends StoredSubscription {
  email: string;
  periodEndsAt: Date;
}

/** The "subscription" table: our copy of what Stripe knows, so that a search never has to ask Stripe. */
export class SubscriptionRepository {
  constructor(private readonly db: Database) {}

  async of(userId: string): Promise<StoredSubscription | null> {
    const [row] = await this.db.select().from(subscription).where(eq(subscription.userId, userId));
    return row ?? null;
  }

  async planOf(userId: string): Promise<Plan> {
    const [row] = await this.db.select({ status: subscription.status }).from(subscription).where(eq(subscription.userId, userId));
    return planOf(row ?? null);
  }

  /** Before the first payment; later, the language and time zone of the latest one. */
  async start(userId: string, customerId: string, locale: Locale, timeZone: string): Promise<void> {
    await this.db
      .insert(subscription)
      .values({ userId, customerId, locale, timeZone })
      .onConflictDoUpdate({ target: subscription.userId, set: { locale, timeZone } });
  }

  async update(customerId: string, facts: SubscriptionFacts): Promise<void> {
    await this.db.update(subscription).set(facts).where(eq(subscription.customerId, customerId));
  }

  /** Customers whose period ended before the moment and that nobody told us about since. */
  async overdue(moment: Date, limit: number): Promise<string[]> {
    const rows = await this.db
      .select({ customerId: subscription.customerId })
      .from(subscription)
      .where(and(inArray(subscription.status, ["trialing", "active", "past_due"]), lt(subscription.periodEndsAt, moment)))
      .limit(limit);
    return rows.map(({ customerId }) => customerId);
  }

  /** Trials that end by the moment and will be paid, whose person was not told yet. */
  async endingTrials(now: Date, by: Date, limit: number): Promise<EndingTrial[]> {
    const rows = await this.db
      .select({ row: subscription, email: user.email })
      .from(subscription)
      .innerJoin(user, eq(user.id, subscription.userId))
      .where(
        and(
          eq(subscription.status, "trialing"),
          isNull(subscription.endsAt),
          isNull(subscription.trialNoticeAt),
          gt(subscription.periodEndsAt, now),
          lte(subscription.periodEndsAt, by),
        ),
      )
      .limit(limit);
    return rows.map(({ row, email }) => ({ ...row, email, periodEndsAt: row.periodEndsAt as Date }));
  }

  async markTold(userId: string, at: Date): Promise<void> {
    await this.db.update(subscription).set({ trialNoticeAt: at }).where(eq(subscription.userId, userId));
  }
}
