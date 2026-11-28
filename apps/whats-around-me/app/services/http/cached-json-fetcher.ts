import type { JsonFetcher } from "./json-fetcher";

/**
 * Decorator: same interface as any JsonFetcher, but keeps responses in the Cloudflare cache for a while.
 * Used for sources that change slowly, so each visitor does not hit them again.
 * Where the Workers cache is not available it simply passes through.
 */
export class CachedJsonFetcher implements JsonFetcher {
  constructor(
    private readonly inner: JsonFetcher,
    private readonly ttlSeconds: number,
  ) {}

  async get<T>(url: URL): Promise<T> {
    const cache = this.workersCache();
    if (!cache) return this.inner.get<T>(url);

    const key = new Request(url.toString());
    const hit = await cache.match(key);
    if (hit) return (await hit.json()) as T;

    const body = await this.inner.get<T>(url);
    const stored = new Response(JSON.stringify(body), {
      headers: { "Content-Type": "application/json", "Cache-Control": `max-age=${this.ttlSeconds}` },
    });
    await cache.put(key, stored);
    return body;
  }

  private workersCache(): Cache | undefined {
    return typeof caches === "undefined" ? undefined : (caches as unknown as { default?: Cache }).default;
  }
}
