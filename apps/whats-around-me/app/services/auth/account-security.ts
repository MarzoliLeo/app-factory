import { and, eq } from "drizzle-orm";

import type { Database } from "../database/database";
import { account, user } from "../database/schema";

export interface SecurityStatus {
  /** Two-step verification is on (the first code was confirmed). */
  twoFactorEnabled: boolean;
  /** Signs in with email and password: only then two-step verification can be turned on (Google and Microsoft have their own). */
  hasPassword: boolean;
}

/**
 * What the account page shows about sign-in security, read straight from the tables: the session cookie keeps a copy
 * of the user for 5 minutes, which could still say "off" right after turning it on.
 */
export class AccountSecurityRepository {
  constructor(private readonly db: Database) {}

  async status(userId: string): Promise<SecurityStatus> {
    const [row] = await this.db
      .select({ twoFactorEnabled: user.twoFactorEnabled, passwordAccount: account.id })
      .from(user)
      .leftJoin(account, and(eq(account.userId, user.id), eq(account.providerId, "credential")))
      .where(eq(user.id, userId))
      .limit(1);
    return { twoFactorEnabled: row?.twoFactorEnabled === true, hasPassword: Boolean(row?.passwordAccount) };
  }
}
