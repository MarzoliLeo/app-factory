type Options<T> = { maxAgeMs: number; /** Only results that pass are stored. */ keep?: (value: T) => boolean };

/**
 * What the pages already loaded in this browser tab, by page and address, for a few minutes: moving between Events,
 * Map, My events and Saved shows them at once instead of asking the server again. Emptied by anything that can change
 * them (use-forget-pages-on-submit.ts). Only in the browser: the server has its own caches (see docs/architecture.md).
 */
export class PageDataCache {
  private readonly entries = new Map<string, { value: unknown; storedAt: number }>();

  constructor(
    private readonly maxEntries: number,
    private readonly now: () => number = Date.now,
  ) {}

  /** The stored result, or a fresh one from load. */
  async remember<T>(key: string, load: () => Promise<T>, { maxAgeMs, keep = () => true }: Options<T>): Promise<T> {
    const entry = this.entries.get(key);
    if (entry && this.now() - entry.storedAt < maxAgeMs) return entry.value as T;

    const value = await load();
    this.entries.delete(key);
    if (keep(value)) {
      this.entries.set(key, { value, storedAt: this.now() });
      // Maps keep insertion order: the first key is the oldest one.
      if (this.entries.size > this.maxEntries) this.entries.delete(this.entries.keys().next().value as string);
    }
    return value;
  }

  /** After anything that can change what the pages show (publishing an event, signing in or out, the language). */
  clear(): void {
    this.entries.clear();
  }

  /** Changes in place what is stored under the keys that begin like this; null forgets it. */
  change<T>(keyStart: string, update: (value: T) => T | null): void {
    for (const [key, entry] of this.entries) {
      if (!key.startsWith(keyStart)) continue;
      const value = update(entry.value as T);
      if (value === null) this.entries.delete(key);
      else entry.value = value;
    }
  }
}

/** The one cache of this tab. */
export const pageData = new PageDataCache(12);

const MINUTE = 60 * 1000;
export const TEN_MINUTES = 10 * MINUTE;
/** For what someone else can change meanwhile: a review of the person's own events. */
export const ONE_MINUTE = MINUTE;
