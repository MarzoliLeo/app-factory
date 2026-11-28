import type { JsonFetcher } from "../../../http/json-fetcher";
import type { EventQuery } from "../../event-provider";
import type { TicketmasterEvent, TicketmasterSearchResponse } from "./api-types";

/** Talks to the Ticketmaster Discovery API (free tier: 5,000 calls a day). */
export class TicketmasterClient {
  private static readonly EVENTS_URL = "https://app.ticketmaster.com/discovery/v2/events.json";
  private static readonly PAGE_SIZE = 100;

  constructor(
    private readonly http: JsonFetcher,
    private readonly apiKey: string,
  ) {}

  async searchEvents(query: EventQuery): Promise<TicketmasterEvent[]> {
    const url = new URL(TicketmasterClient.EVENTS_URL);
    url.searchParams.set("apikey", this.apiKey);
    url.searchParams.set("latlong", `${query.location.latitude},${query.location.longitude}`);
    url.searchParams.set("radius", String(Math.round(query.radiusKm)));
    url.searchParams.set("unit", "km");
    url.searchParams.set("size", String(TicketmasterClient.PAGE_SIZE));
    url.searchParams.set("sort", "date,asc");
    // Ticketmaster wants full timestamps without milliseconds.
    url.searchParams.set("startDateTime", `${query.fromDay}T00:00:00Z`);
    url.searchParams.set("endDateTime", `${query.toDay}T23:59:59Z`);
    url.searchParams.set("locale", "*");

    const body = await this.http.get<TicketmasterSearchResponse>(url);
    return body._embedded?.events ?? [];
  }
}
