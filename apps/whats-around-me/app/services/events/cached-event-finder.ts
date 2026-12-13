import type { DayRange } from "../../models/day-range";
import type { Location } from "../../models/location";
import type { Locale } from "../../i18n/messages";
import type { EventFinder } from "./event-finder";
import type { EventSearchResult } from "./event-search-service";

/** Shared between requests in the same server instance. */
export type SearchResultStore = Map<string, { expiresAt: number; result: EventSearchResult }>;

/**
 * Decorator: the same search (place, days, language) is answered from a cache for an hour, so popular searches
 * cost almost no CPU. Two layers: this server's memory, then the Cloudflare cache shared by the data centre.
 * Events change once a day, so an hour-old list is still right. A result where a source failed is never kept.
 * The list is the same for everyone: the limit for anonymous visitors and the saved hearts are applied after.
 */
export class CachedEventFinder implements EventFinder {
  private static readonly MAX_ENTRIES = 200;
  /** About 100 m: two searches from the same street share the result. */
  private static readonly COORDINATE_DECIMALS = 3;

  constructor(
    private readonly inner: EventFinder,
    private readonly ttlSeconds: number,
    private readonly memory: SearchResultStore,
    private readonly shared: Cache | undefined,
    private readonly now: () => number = Date.now,
  ) {}

  async findNear(location: Location, range: DayRange, language: Locale): Promise<EventSearchResult> {
    const key = this.key(location, range, language);
    const remembered = this.memory.get(key);
    if (remembered && remembered.expiresAt > this.now()) return remembered.result;

    const fromShared = await this.shared?.match(key);
    if (fromShared) return this.remember(key, (await fromShared.json()) as EventSearchResult);

    const result = await this.inner.findNear(location, range, language);
    if (result.failedProviders.length > 0) return result;
    await this.shared?.put(
      key,
      new Response(JSON.stringify(result), {
        headers: { "Content-Type": "application/json", "Cache-Control": `max-age=${this.ttlSeconds}` },
      }),
    );
    return this.remember(key, result);
  }

  private remember(key: string, result: EventSearchResult): EventSearchResult {
    if (this.memory.size >= CachedEventFinder.MAX_ENTRIES) {
      const oldest = this.memory.keys().next().value;
      if (oldest !== undefined) this.memory.delete(oldest);
    }
    this.memory.set(key, { expiresAt: this.now() + this.ttlSeconds * 1000, result });
    return result;
  }

  /** The Cloudflare cache is keyed by URL: this one is never fetched, it only names the entry. */
  private key(location: Location, range: DayRange, language: Locale): string {
    const decimals = CachedEventFinder.COORDINATE_DECIMALS;
    const params = new URLSearchParams({
      lat: location.latitude.toFixed(decimals),
      lng: location.longitude.toFixed(decimals),
      from: range.from,
      to: range.to,
      lang: language,
    });
    return `https://search-cache.internal/events?${params}`;
  }
}
