import type { JsonFetcher } from "./json-fetcher";

/** Shared between requests in the same server process. */
export type MemoryCacheStore = Map<string, { expiresAt: number; value: unknown }>;

/**
 * Decorator: keeps responses in the server's memory, already parsed.
 * First layer of cache: it works everywhere (also on *.workers.dev, where the Cloudflare Cache API does nothing)
 * and saves re-parsing large responses, which counts against the 10 ms CPU limit of the free plan.
 * Memory is per server instance and can be cleared by Cloudflare at any time: it is a best effort, not storage.
 */
export class MemoryCachedJsonFetcher implements JsonFetcher {
  private static readonly MAX_ENTRIES = 500;

  constructor(
    private readonly inner: JsonFetcher,
    private readonly ttlSeconds: number,
    private readonly store: MemoryCacheStore,
  ) {}

  async get<T>(url: URL): Promise<T> {
    const key = url.toString();
    const hit = this.store.get(key);
    if (hit && hit.expiresAt > Date.now()) return hit.value as T;

    const value = await this.inner.get<T>(url);
    this.evictOldestIfFull();
    this.store.set(key, { expiresAt: Date.now() + this.ttlSeconds * 1000, value });
    return value;
  }

  /** A Map keeps insertion order, so the first key is the oldest entry. */
  private evictOldestIfFull(): void {
    if (this.store.size < MemoryCachedJsonFetcher.MAX_ENTRIES) return;
    const oldest = this.store.keys().next().value;
    if (oldest !== undefined) this.store.delete(oldest);
  }
}
