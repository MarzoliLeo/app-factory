import { and, between, eq, gte, inArray, isNotNull, isNull, lte, sql } from "drizzle-orm";
import type { ImportedEvent } from "whats-around-me-event-contract";

import type { EventCategory, EventOrganiser } from "../../models/event";
import type { IllustrationKey } from "../../models/illustration";
import type { Database } from "../database/database";
import { event } from "../database/schema";
import type { DuplicateCandidate, DuplicateMark } from "./duplicate-finder";

export type StoredEventRow = typeof event.$inferSelect;

/** An imported event ready to be written, with the fingerprint of its content. */
export interface EventToWrite {
  imported: ImportedEvent;
  contentHash: string;
  /** Only for the events people publish themselves. */
  organiser?: EventOrganiser;
  /** For adults only; the sources do not say it. */
  adultsOnly?: boolean;
}

/**
 * D1 accepts at most 100 values in one statement: a row has ~20, so each row is its own statement, sent 100 at a time
 * in one batch (one round trip); deletions list at most 100 ids per statement.
 */
const PER_ROUND_TRIP = 100;

/** Reads and writes the "event" table. Knows SQL, not the import rules (those are in EventImportService). */
export class StoredEventRepository {
  constructor(private readonly db: Database) {}

  /** id → content hash of every stored event of a source. */
  async fingerprintsOf(source: string): Promise<Map<string, string>> {
    const rows = await this.db
      .select({ id: event.id, contentHash: event.contentHash })
      .from(event)
      .where(eq(event.source, source));
    return new Map(rows.map((row) => [row.id, row.contentHash]));
  }

  /** Inserts new events and rewrites changed ones. */
  async write(source: string, events: EventToWrite[]): Promise<void> {
    const statements = events.map((toWrite) => {
      const row = toRow(source, toWrite);
      const { id: _id, ...changes } = row;
      return this.db.insert(event).values(row).onConflictDoUpdate({ target: event.id, set: changes });
    });
    for (const chunk of chunks(statements)) {
      await this.db.batch(chunk as [(typeof chunk)[number], ...typeof chunk]);
    }
  }

  async remove(ids: string[]): Promise<void> {
    for (const chunk of chunks(ids)) {
      await this.db.delete(event).where(inArray(event.id, chunk));
    }
  }

  /** Whether the event online is for adults only. */
  async isAdultsOnly(id: string): Promise<boolean> {
    const [row] = await this.db.select({ adultsOnly: event.adultsOnly }).from(event).where(eq(event.id, id));
    return row?.adultsOnly ?? false;
  }

  /** Events to show: inside the box, with days overlapping [fromDay, toDay], without the copies of other sources. */
  async inBox(box: CoordinateBox, fromDay: string, toDay: string): Promise<StoredEventRow[]> {
    return this.db
      .select()
      .from(event)
      .where(
        and(
          between(event.latitude, box.south, box.north),
          between(event.longitude, box.west, box.east),
          gte(event.lastDay, fromDay),
          lte(event.firstDay, toDay),
          isNull(event.duplicateOf),
        ),
      );
  }

  /** At most 100 ids, the values D1 accepts in one statement. */
  async byIds(ids: string[]): Promise<StoredEventRow[]> {
    return ids.length === 0 ? [] : this.db.select().from(event).where(inArray(event.id, ids));
  }

  /** Every event inside the box, hidden ones too, with only what the search for duplicates needs. */
  async duplicateCandidates(box: CoordinateBox): Promise<DuplicateCandidate[]> {
    return this.db
      .select({
        id: event.id,
        source: event.source,
        title: event.title,
        firstDay: event.firstDay,
        lastDay: event.lastDay,
        days: event.days,
        latitude: event.latitude,
        longitude: event.longitude,
        duplicateOf: event.duplicateOf,
        descriptionLength: sql<number>`coalesce(length(${event.description}), 0)`,
        facts: sql<number>`(${event.openingHours} is not null) + (${event.venueName} is not null) + (${event.address} is not null) + (coalesce(${event.admission}, 'null') <> 'null')`,
      })
      .from(event)
      .where(and(between(event.latitude, box.south, box.north), between(event.longitude, box.west, box.east)));
  }

  /** Every event of a source with its position, type and image: to find those that need a new image. */
  async illustrationsOf(source: string): Promise<IllustrationRow[]> {
    return this.db.select(illustrationColumns).from(event).where(eq(event.source, source)) as Promise<IllustrationRow[]>;
  }

  /** The events inside the box that have an image and are not over before fromDay. */
  async illustratedIn(box: CoordinateBox, fromDay: string): Promise<IllustrationRow[]> {
    return this.db
      .select(illustrationColumns)
      .from(event)
      .where(
        and(
          between(event.latitude, box.south, box.north),
          between(event.longitude, box.west, box.east),
          gte(event.lastDay, fromDay),
          isNotNull(event.illustration),
        ),
      ) as Promise<IllustrationRow[]>;
  }

  async setIllustrations(chosen: Map<string, IllustrationKey>): Promise<void> {
    const statements = [...chosen].map(([id, illustration]) => this.db.update(event).set({ illustration }).where(eq(event.id, id)));
    for (const chunk of chunks(statements)) {
      await this.db.batch(chunk as [(typeof chunk)[number], ...typeof chunk]);
    }
  }

  async markDuplicates(marks: DuplicateMark[]): Promise<void> {
    const statements = marks.map(({ id, duplicateOf }) => this.db.update(event).set({ duplicateOf }).where(eq(event.id, id)));
    for (const chunk of chunks(statements)) {
      await this.db.batch(chunk as [(typeof chunk)[number], ...typeof chunk]);
    }
  }
}

export interface IllustrationRow {
  id: string;
  category: EventCategory;
  latitude: number;
  longitude: number;
  illustration: string | null;
}

const illustrationColumns = {
  id: event.id,
  category: event.category,
  latitude: event.latitude,
  longitude: event.longitude,
  illustration: event.illustration,
};

export interface CoordinateBox {
  south: number;
  north: number;
  west: number;
  east: number;
}

/** "<source>:<id at the source>": the same event from the same source always gets the same id. */
export function storedEventId(source: string, sourceId: string): string {
  return `${source}:${sourceId}`;
}

function toRow(source: string, { imported, contentHash, organiser, adultsOnly }: EventToWrite): typeof event.$inferInsert {
  const { sourceId, ...fields } = imported;
  // Importers on contract 1.0 leave admission out: null, so a rewrite clears an old value instead of keeping it.
  return { id: storedEventId(source, sourceId), source, ...fields, moreImages: fields.moreImages ?? [], admission: fields.admission ?? null, organiser: organiser ?? null, adultsOnly: adultsOnly ?? false, contentHash };
}

function chunks<T>(items: T[]): T[][] {
  const result: T[][] = [];
  for (let start = 0; start < items.length; start += PER_ROUND_TRIP) result.push(items.slice(start, start + PER_ROUND_TRIP));
  return result;
}
