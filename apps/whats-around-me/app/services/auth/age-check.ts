import { and, eq, isNull } from "drizzle-orm";

import { isAdult, type AgeGate } from "../../models/adults-only";
import type { Database } from "../database/database";
import { user } from "../database/schema";
import type { CurrentUser } from "./current-user";

/**
 * Whether someone may see the events for adults, from the birth date they gave ("user" table). Read only when there is
 * such an event to show: the session cookie does not carry it, and most searches never need it.
 */
export class AgeCheck {
  constructor(private readonly db: Database) {}

  /** Null when they may see them. */
  async gateOf(person: Pick<CurrentUser, "id"> | null, today: string): Promise<AgeGate | null> {
    if (!person) return "sign-in";
    const [row] = await this.db.select({ birthDate: user.birthDate }).from(user).where(eq(user.id, person.id));
    if (!row?.birthDate) return "birth-date";
    return isAdult(row.birthDate, today) ? null : "minor";
  }

  /** Kept once: a second date is ignored, so nobody can try again with another year. */
  async setBirthDate(userId: string, birthDate: string): Promise<void> {
    await this.db.update(user).set({ birthDate }).where(and(eq(user.id, userId), isNull(user.birthDate)));
  }
}
