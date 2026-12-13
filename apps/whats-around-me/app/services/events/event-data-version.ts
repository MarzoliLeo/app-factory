/** Shared between requests in the same server instance: the last version read and when. */
export interface DataVersionState {
  value?: string;
  checkedAt?: number;
}

/** Where the version comes from: the time of the last import that changed the events (see ImportRunRepository). */
export interface LatestChangeSource {
  latestChange(): Promise<Date | null>;
}

/**
 * A label that changes whenever an import adds, changes or removes events. The search cache puts it in its keys, so
 * after an import the next searches miss the old entries and read the new events, in every data centre at once.
 * Reading it is one small query, done at most once a minute per server instance.
 */
export class EventDataVersion {
  static readonly CHECK_EVERY_MS = 60_000;

  constructor(
    private readonly source: LatestChangeSource,
    private readonly state: DataVersionState,
    private readonly now: () => number = Date.now,
  ) {}

  async current(): Promise<string> {
    const { value, checkedAt } = this.state;
    if (value !== undefined && checkedAt !== undefined && this.now() - checkedAt < EventDataVersion.CHECK_EVERY_MS) {
      return value;
    }
    const latest = await this.source.latestChange();
    this.state.value = latest ? String(latest.getTime()) : "none";
    this.state.checkedAt = this.now();
    return this.state.value;
  }
}
