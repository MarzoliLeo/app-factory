/**
 * Searches already loaded in this browser tab, by address ("?q=Cesena&from=…"), for a few minutes.
 * Going back to the Events tab shows the same results at once instead of asking the server again.
 * Only in the browser: the server has its own caches (see docs/architecture.md).
 */
export class SearchResultCache<T> {
  private readonly entries = new Map<string, { value: T; storedAt: number }>();

  constructor(
    private readonly maxAgeMs: number,
    private readonly maxEntries: number,
    private readonly now: () => number = Date.now,
  ) {}

  /** The stored result, or a fresh one from load. Only results that pass keep are stored. */
  async remember(key: string, load: () => Promise<T>, keep: (value: T) => boolean): Promise<T> {
    const entry = this.entries.get(key);
    if (entry && this.now() - entry.storedAt < this.maxAgeMs) return entry.value;

    const value = await load();
    this.entries.delete(key);
    if (keep(value)) {
      this.entries.set(key, { value, storedAt: this.now() });
      // Maps keep insertion order: the first key is the oldest one.
      if (this.entries.size > this.maxEntries) this.entries.delete(this.entries.keys().next().value as string);
    }
    return value;
  }

  /** After anything that can change the results (saving an event, signing in or out, the language). */
  clear(): void {
    this.entries.clear();
  }
}

const TEN_MINUTES = 10 * 60 * 1000;

/** The one cache of this tab, shared by the Events page and the hook that empties it. */
export const searchResults = new SearchResultCache<unknown>(TEN_MINUTES, 10);
