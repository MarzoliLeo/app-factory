import { sql } from "drizzle-orm";

import type { PaymentFact } from "../../models/payment-record";
import type { Database } from "../database/database";
import { paymentRecord, subscription } from "../database/schema";

/** The register of payments (table "payment_record"): lines are only added, never changed or deleted. */
export class PaymentLog {
  constructor(private readonly db: Database) {}

  async add(fact: PaymentFact): Promise<void> {
    const userId = sql<string>`(select ${subscription.userId} from ${subscription} where ${subscription.customerId} = ${fact.customerId})`;
    await this.db.insert(paymentRecord).values({ ...fact, userId }).onConflictDoNothing();
  }
}
