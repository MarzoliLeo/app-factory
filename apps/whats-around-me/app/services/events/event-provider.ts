import type { Event } from "../../models/event";
import type { Location } from "../../models/location";

export interface EventQuery {
  location: Location;
  radiusKm: number;
  /** First and last day of interest, YYYY-MM-DD. */
  fromDay: string;
  toDay: string;
}

/**
 * A source of events (Strategy pattern): each source implements this the same way,
 * so the search service can combine any number of them without knowing their details.
 */
export interface EventProvider {
  /** Machine name, used in ids and logs. */
  readonly name: string;
  search(query: EventQuery): Promise<Event[]>;
}
