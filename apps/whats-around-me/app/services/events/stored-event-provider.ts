import type { Event } from "../../models/event";
import { coverOf, morePhotosOf } from "../../models/event-cover";
import { boxAround, distanceKm } from "../geo/distance";
import type { StoredEventRepository, StoredEventRow } from "../import/stored-event-repository";
import type { EventProvider, EventQuery } from "./event-provider";

/**
 * Events from our own database, written every day by the importers (see docs/event-import.md).
 * A search is one query: the box of coordinates around the place and the chosen days (indexed), then exact
 * distances on the few rows left. No source is contacted while a visitor searches.
 */
export class StoredEventProvider implements EventProvider {
  readonly name = "stored-events";

  constructor(private readonly events: StoredEventRepository) {}

  async search(query: EventQuery): Promise<Event[]> {
    const rows = await this.events.inBox(boxAround(query.location, query.radiusKm), query.fromDay, query.toDay);
    const inRadius = rows.filter((row) => distanceKm(query.location, row) <= query.radiusKm);
    return nearestOfEachGroup(inRadius, query).map((row) => toEvent(row, query.language));
  }

  /** Events already found by a search, to read the rest of them. Those deleted meanwhile are missing. */
  async byIds(ids: string[], language: EventQuery["language"]): Promise<Event[]> {
    return (await this.events.byIds(ids)).map((row) => toEvent(row, language));
  }
}

/** An event held in several places shows once, in the place nearest to the visitor. */
function nearestOfEachGroup(rows: StoredEventRow[], query: EventQuery): StoredEventRow[] {
  const nearest = new Map<string, StoredEventRow>();
  for (const row of rows) {
    const key = row.groupId ? `${row.source}:${row.groupId}` : row.id;
    const current = nearest.get(key);
    if (!current || distanceKm(query.location, row) < distanceKm(query.location, current)) nearest.set(key, row);
  }
  return [...nearest.values()];
}

/** The row in the visitor's language: translated texts where the source has them, the original ones otherwise. */
function toEvent(row: StoredEventRow, language: EventQuery["language"]): Event {
  const translated = row.translations[language];
  const morePhotos = morePhotosOf(row);
  return {
    id: row.id,
    title: translated?.title ?? row.title,
    description: translated?.description ?? row.description,
    category: row.category as Event["category"],
    firstDay: row.firstDay,
    lastDay: row.lastDay,
    days: row.days,
    openingHours: translated?.openingHours ?? row.openingHours,
    venueName: row.venueName,
    address: row.address,
    latitude: row.latitude,
    longitude: row.longitude,
    edition: row.edition,
    suggestedCompany: row.suggestedCompany,
    image: coverOf(row),
    ...(morePhotos.length > 0 && { morePhotos }),
    admission: row.admission ?? null,
    source: { provider: row.source, url: translated?.url ?? row.url },
    organiser: row.organiser ?? null,
    ...(row.adultsOnly && { adultsOnly: true }),
  };
}
