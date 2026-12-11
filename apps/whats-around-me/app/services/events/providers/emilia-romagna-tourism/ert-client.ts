import type { JsonFetcher } from "../../../http/json-fetcher";
import type { ErtEvent, ErtEventsPage } from "./api-types";
import { withNormalisedDates } from "./ert-dates";

/**
 * Talks to the Emilia-Romagna Tourism API. Only knows how to page through it; mapping is elsewhere.
 * The whole region has a few hundred active events, so we read them all and filter by distance ourselves
 * (the API's town filter is ignored by the server).
 */
export class ErtClient {
  /**
   * Transition address announced on 2026-10-30 in the official spec (github.com/APT-Servizi/openapi-ert):
   * the old host emiliaromagnaturismo.it now redirects to the new portal and answers 404.
   * Same endpoints and parameters. To be replaced when visitemiliaromagna.it publishes the final API (early 2027).
   */
  private static readonly EVENTS_URL = "https://stage.emiliaromagnaturismo.it/opendata/v1/events";
  /** The whole region in one answer (135 events on 2026-12-11): one request instead of two in a row. */
  private static readonly PAGE_SIZE = 300;
  /** Safety stop in case the API keeps returning a "next" link. */
  private static readonly MAX_PAGES = 10;

  constructor(private readonly http: JsonFetcher) {}

  async fetchPublishedActiveEvents(): Promise<ErtEvent[]> {
    const events: ErtEvent[] = [];
    for (let page = 1; page <= ErtClient.MAX_PAGES; page++) {
      const body = await this.http.get<ErtEventsPage>(this.pageUrl(page));
      for (const event of body.data) {
        if (event.status !== 1 || event.scaduto !== 0) continue;
        const clean = withNormalisedDates(event);
        if (clean) events.push(clean);
      }
      if (!body.links.next) break;
    }
    return events;
  }

  private pageUrl(page: number): URL {
    const url = new URL(ErtClient.EVENTS_URL);
    url.searchParams.set("lang", "it");
    url.searchParams.set("limit", String(ErtClient.PAGE_SIZE));
    url.searchParams.set("page", String(page));
    return url;
  }
}
