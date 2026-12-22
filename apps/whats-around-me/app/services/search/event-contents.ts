import { EVENTS_AT_A_TIME, type EventContent } from "../../models/event-listing";

/** After a request that failed (no connection, usually); twice as long at each failure in a row, up to 32 times. */
const RETRY_MS = 2000;

type Fetch = (ids: string[]) => Promise<Record<string, EventContent>>;

/**
 * The texts and details of the events seen in this browser tab, by event id. Asked for just before they are needed
 * (hooks/use-event-contents.ts): requests made together travel together, and nothing is asked twice.
 */
export class EventContents {
  private known = new Map<string, EventContent | null>();
  private readonly asked = new Set<string>();
  private waiting: string[] = [];
  private readonly listeners = new Set<() => void>();
  private failures = 0;
  /** Changes at every arrival: how React knows. */
  version = 0;

  constructor(
    private readonly fetch: Fetch,
    private readonly retryMs = RETRY_MS,
  ) {}

  /** Undefined: not here yet. Null: the event no longer exists. */
  get(id: string): EventContent | null | undefined {
    return this.known.get(id);
  }

  want(ids: string[]): void {
    const missing = ids.filter((id) => !this.known.has(id) && !this.asked.has(id));
    if (missing.length === 0) return;
    for (const id of missing) this.asked.add(id);
    if (this.waiting.length === 0) queueMicrotask(() => this.send());
    this.waiting.push(...missing);
  }

  /** After anything that can change what a person may see (their age, the language). */
  clear(): void {
    this.known = new Map();
    this.asked.clear();
    this.waiting = [];
    this.changed();
  }

  readonly subscribe = (listener: () => void): (() => void) => {
    this.listeners.add(listener);
    return () => void this.listeners.delete(listener);
  };

  private send(): void {
    const ids = this.waiting;
    this.waiting = [];
    for (let start = 0; start < ids.length; start += EVENTS_AT_A_TIME) void this.load(ids.slice(start, start + EVENTS_AT_A_TIME));
  }

  private async load(ids: string[]): Promise<void> {
    const { known } = this;
    try {
      const contents = await this.fetch(ids);
      this.failures = 0;
      if (known !== this.known) return; // cleared meanwhile: this answer is of before
      for (const id of ids) known.set(id, contents[id] ?? null);
    } catch {
      await new Promise((resolve) => setTimeout(resolve, this.retryMs * 2 ** Math.min(this.failures++, 5)));
      if (known !== this.known) return;
    }
    for (const id of ids) this.asked.delete(id);
    this.changed();
  }

  private changed(): void {
    this.version++;
    for (const listener of this.listeners) listener();
  }
}

/** The one of this tab. */
export const eventContents = new EventContents(async (ids) => {
  const answer = await fetch(`/event-contents?${new URLSearchParams(ids.map((id) => ["id", id]))}`);
  if (!answer.ok) throw new Error(`Event contents: ${answer.status}`);
  return answer.json();
});
