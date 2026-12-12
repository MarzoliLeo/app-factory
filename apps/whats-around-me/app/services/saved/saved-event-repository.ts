import { and, asc, eq, gte, lte, sql, type SQL } from "drizzle-orm";

import type { Locale } from "../../i18n/messages";
import type { Event } from "../../models/event";
import type { SavedEvent } from "../../models/saved-event";
import type { Database } from "../database/database";
import { reminder, savedEvent, user } from "../database/schema";

/** A reminder ready to be emailed. */
export interface DueReminder {
  userId: string;
  email: string;
  locale: Locale;
  event: Event;
  day: string;
}

/** Saved events and their reminders in D1. Every method is scoped to one user, except the reminder run. */
export class SavedEventRepository {
  constructor(private readonly db: Database) {}

  /** The user's saved events, soonest day first. */
  async list(userId: string): Promise<SavedEvent[]> {
    return this.select(eq(savedEvent.userId, userId));
  }

  async find(userId: string, eventId: string): Promise<SavedEvent | null> {
    const [saved] = await this.select(and(eq(savedEvent.userId, userId), eq(savedEvent.eventId, eventId)));
    return saved ?? null;
  }

  private async select(where: SQL | undefined): Promise<SavedEvent[]> {
    const rows = await this.db
      .select({ event: savedEvent.event, day: savedEvent.day, sendOn: reminder.sendOn })
      .from(savedEvent)
      .leftJoin(reminder, and(eq(reminder.userId, savedEvent.userId), eq(reminder.eventId, savedEvent.eventId)))
      .where(where)
      .orderBy(asc(savedEvent.day));
    return rows.map((row) => ({ event: withImageField(row.event), day: row.day, reminder: row.sendOn !== null }));
  }

  /** Ids of the user's saved events, to show "Saved" on the cards of a search. */
  async savedIds(userId: string): Promise<string[]> {
    const rows = await this.db.select({ id: savedEvent.eventId }).from(savedEvent).where(eq(savedEvent.userId, userId));
    return rows.map((row) => row.id);
  }

  /** Saves the event, or updates the copy and the day if it was already saved. */
  async save(userId: string, event: Event, day: string): Promise<void> {
    await this.db
      .insert(savedEvent)
      .values({ userId, eventId: event.id, day, event })
      .onConflictDoUpdate({ target: [savedEvent.userId, savedEvent.eventId], set: { day, event } });
  }

  /** Removes the event and its reminder (ON DELETE CASCADE). */
  async remove(userId: string, eventId: string): Promise<void> {
    await this.db.delete(savedEvent).where(and(eq(savedEvent.userId, userId), eq(savedEvent.eventId, eventId)));
  }

  /** Turns the email reminder on. The event must be saved first (the foreign key refuses it otherwise). */
  async setReminder(userId: string, eventId: string, sendOn: string, locale: Locale): Promise<void> {
    await this.db
      .insert(reminder)
      .values({ userId, eventId, sendOn, locale })
      .onConflictDoUpdate({ target: [reminder.userId, reminder.eventId], set: { sendOn, locale } });
  }

  async removeReminder(userId: string, eventId: string): Promise<void> {
    await this.db.delete(reminder).where(and(eq(reminder.userId, userId), eq(reminder.eventId, eventId)));
  }

  /** Reminders to send today: due now, for events that have not passed yet. */
  async dueReminders(today: string, limit: number): Promise<DueReminder[]> {
    return this.db
      .select({
        userId: reminder.userId,
        email: user.email,
        locale: reminder.locale,
        event: savedEvent.event,
        day: savedEvent.day,
      })
      .from(reminder)
      .innerJoin(savedEvent, and(eq(savedEvent.userId, reminder.userId), eq(savedEvent.eventId, reminder.eventId)))
      .innerJoin(user, eq(user.id, reminder.userId))
      .where(and(lte(reminder.sendOn, today), gte(savedEvent.day, today)))
      .orderBy(asc(reminder.sendOn))
      .limit(limit);
  }

  /** Reminders whose event day has passed: they can no longer be useful. */
  async removeExpiredReminders(today: string): Promise<void> {
    await this.db.run(
      sql`DELETE FROM ${reminder} WHERE (user_id, event_id) IN (SELECT user_id, event_id FROM ${savedEvent} WHERE day < ${today})`,
    );
  }
}

/** Events saved before pictures existed (December 2026) have no image field: read them as "no picture". */
function withImageField(event: Event): Event {
  return { ...event, image: event.image ?? null };
}
