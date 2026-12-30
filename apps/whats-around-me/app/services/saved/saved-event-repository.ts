import { and, asc, eq, lte, type SQL } from "drizzle-orm";

import type { Locale } from "../../i18n/messages";
import type { Event, EventImage } from "../../models/event";
import { coverOf, type EventPictures } from "../../models/event-cover";
import { reminderTimeAt } from "../../models/reminder-time";
import type { SavedEvent } from "../../models/saved-event";
import type { Database } from "../database/database";
import { event as storedEvent, reminder, savedEvent, user } from "../database/schema";

/** A reminder ready to be emailed. */
export interface DueReminder {
  userId: string;
  email: string;
  locale: Locale;
  event: Event;
  day: string;
  /** The user's time zone, saved with the reminder. */
  timeZone: string;
}

/** A reminder to turn on: when the email goes out, and in which zone and language it is written. */
export interface NewReminder {
  sendAt: Date;
  timeZone: string;
  locale: Locale;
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
      .select({
        event: savedEvent.event,
        day: savedEvent.day,
        sendAt: reminder.sendAt,
        timeZone: reminder.timeZone,
        current: { id: storedEvent.id, organiser: storedEvent.organiser, image: storedEvent.image, illustration: storedEvent.illustration },
      })
      .from(savedEvent)
      .leftJoin(reminder, and(eq(reminder.userId, savedEvent.userId), eq(reminder.eventId, savedEvent.eventId)))
      .leftJoin(storedEvent, eq(storedEvent.id, savedEvent.eventId))
      .where(where)
      .orderBy(asc(savedEvent.day));
    return rows.map((row) => ({
      event: { ...row.event, image: savedCover(row.event.image, row.current) },
      day: row.day,
      reminder: row.sendAt && row.timeZone ? reminderTimeAt(row.sendAt, row.day, row.timeZone) : null,
    }));
  }

  /** Ids of the user's saved events, to show "Saved" on the cards of a search. */
  async savedIds(userId: string): Promise<string[]> {
    const rows = await this.db.select({ id: savedEvent.eventId }).from(savedEvent).where(eq(savedEvent.userId, userId));
    return rows.map((row) => row.id);
  }

  /** Saves the event, or updates the copy and the day if it was already saved. */
  async save(userId: string, event: Event, day: string, reviewSubject: string | null): Promise<void> {
    await this.db
      .insert(savedEvent)
      .values({ userId, eventId: event.id, day, event, reviewSubject })
      .onConflictDoUpdate({ target: [savedEvent.userId, savedEvent.eventId], set: { day, event, reviewSubject } });
  }

  /** Their copy of an event, to review it once it has left the search. */
  async forReview(userId: string, eventId: string): Promise<{ event: Event; subject: string | null } | null> {
    const [row] = await this.db
      .select({ event: savedEvent.event, subject: savedEvent.reviewSubject })
      .from(savedEvent)
      .where(and(eq(savedEvent.userId, userId), eq(savedEvent.eventId, eventId)));
    return row ?? null;
  }

  /** Removes the event and its reminder (ON DELETE CASCADE). */
  async remove(userId: string, eventId: string): Promise<void> {
    await this.db.delete(savedEvent).where(and(eq(savedEvent.userId, userId), eq(savedEvent.eventId, eventId)));
  }

  /** Turns the email reminder on, or moves it to another time. The event must be saved first (the foreign key refuses it otherwise). */
  async setReminder(userId: string, eventId: string, next: NewReminder): Promise<void> {
    await this.db
      .insert(reminder)
      .values({ userId, eventId, ...next })
      .onConflictDoUpdate({ target: [reminder.userId, reminder.eventId], set: next });
  }

  async removeReminder(userId: string, eventId: string): Promise<void> {
    await this.db.delete(reminder).where(and(eq(reminder.userId, userId), eq(reminder.eventId, eventId)));
  }

  /** Reminders whose moment has come, oldest first (the run after a failure retries them). */
  async dueReminders(now: Date, limit: number): Promise<DueReminder[]> {
    return this.db
      .select({
        userId: reminder.userId,
        email: user.email,
        locale: reminder.locale,
        event: savedEvent.event,
        day: savedEvent.day,
        timeZone: reminder.timeZone,
      })
      .from(reminder)
      .innerJoin(savedEvent, and(eq(savedEvent.userId, reminder.userId), eq(savedEvent.eventId, reminder.eventId)))
      .innerJoin(user, eq(user.id, reminder.userId))
      .where(lte(reminder.sendAt, now))
      .orderBy(asc(reminder.sendAt))
      .limit(limit);
  }
}

/**
 * The picture of a saved copy as the search shows it today: the event's current one. When the event is no longer in the
 * search only its organiser's own picture, kept in the copy, is still there to show.
 */
function savedCover(saved: EventImage | null | undefined, current: EventPictures | null): EventImage | null {
  if (current) return coverOf(current);
  return saved?.url.startsWith("/event-pictures/") ? saved : null;
}
