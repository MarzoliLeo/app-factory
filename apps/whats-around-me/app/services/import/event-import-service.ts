import { importBatchSchema, type ImportedEvent, type ImportResult } from "whats-around-me-event-contract";

import { boxContaining } from "../geo/distance";
import { findDuplicateMarks } from "./duplicate-finder";
import { fingerprint } from "./event-fingerprint";
import type { ImportRunRepository, ImportRunRow } from "./import-run-repository";
import { MAX_DISTANCE_KM } from "./same-event";
import { storedEventId, type EventToWrite, type StoredEventRepository } from "./stored-event-repository";

/**
 * Receives what an importer found and writes it to the database (called by the importers' Worker through the
 * EventImport entrypoint, see server/event-import-entrypoint.ts). The rules:
 * - every batch is checked against the shared contract: invalid data is rejected and nothing is written;
 * - each event is compared with the stored one by its fingerprint (event-fingerprint.ts): new ones are added, changed
 *   ones rewritten, identical ones not written at all; stored events the source no longer has are removed;
 * - a run with far fewer events than the source had (less than half, with at least MIN_EVENTS_FOR_DROP_CHECK before)
 *   is "suspicious": usually the site changed and the importer reads nothing. New and changed events are written but
 *   nothing is removed, so the search does not empty, and the importer raises an alert;
 * - events another source already publishes are hidden, not deleted (duplicate-finder.ts);
 * - every run is logged in import_run.
 */
export class EventImportService {
  static readonly MIN_EVENTS_FOR_DROP_CHECK = 10;

  constructor(
    private readonly events: StoredEventRepository,
    private readonly runs: ImportRunRepository,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async save(input: unknown): Promise<ImportResult> {
    const startedAt = this.now();
    const parsed = importBatchSchema.safeParse(input);
    if (!parsed.success) {
      const message = `Invalid batch: ${parsed.error.issues.slice(0, 5).map(describeIssue).join("; ")}`;
      return this.log(sourceOf(input), startedAt, { status: "rejected", ...NOTHING, message });
    }

    const { source, events } = parsed.data;
    const stored = await this.events.fingerprintsOf(source);
    const changes = await compare(source, events, stored);
    const suspicious = stored.size >= EventImportService.MIN_EVENTS_FOR_DROP_CHECK && events.length < stored.size / 2;

    await this.events.write(source, [...changes.added, ...changes.updated], startedAt);
    if (!suspicious) await this.events.remove(changes.gone);
    if (changes.added.length + changes.updated.length > 0) await this.hideDuplicatesAround(events);

    return this.log(source, startedAt, {
      status: suspicious ? "suspicious" : "ok",
      received: events.length,
      added: changes.added.length,
      updated: changes.updated.length,
      unchanged: changes.unchanged,
      removed: suspicious ? 0 : changes.gone.length,
      message: suspicious ? `Received ${events.length} events, the source had ${stored.size}: nothing removed` : null,
    });
  }

  /**
   * Looks again for duplicates where this source has events. Removed events need nothing: the database itself shows
   * again what was hidden behind them.
   */
  private async hideDuplicatesAround(events: ImportedEvent[]): Promise<void> {
    const candidates = await this.events.duplicateCandidates(boxContaining(events, MAX_DISTANCE_KM));
    await this.events.markDuplicates(findDuplicateMarks(candidates));
  }

  /** The importer could not read its source at all (after its retries): logged as a failed run. */
  async reportFailure(source: string, message: string): Promise<void> {
    await this.log(source, this.now(), { status: "failed", ...NOTHING, message });
  }

  /** The latest run of every source, for the "source not updated" check. */
  latestRuns(): Promise<ImportRunRow[]> {
    return this.runs.latestPerSource();
  }

  /** Writes the run in import_run and returns it as the answer to the importer. */
  private async log<T extends LoggedRun>(source: string, startedAt: Date, run: T): Promise<T> {
    await this.runs.record({ source, startedAt, finishedAt: this.now(), ...run, message: run.message?.slice(0, 2000) ?? null });
    return run;
  }
}

type LoggedRun = Omit<ImportResult, "status"> & { status: ImportRunRow["status"] };

const NOTHING = { received: 0, added: 0, updated: 0, unchanged: 0, removed: 0 };

interface Changes {
  added: EventToWrite[];
  updated: EventToWrite[];
  unchanged: number;
  /** Ids stored but not in this batch. */
  gone: string[];
}

async function compare(source: string, events: ImportedEvent[], stored: Map<string, string>): Promise<Changes> {
  const changes: Changes = { added: [], updated: [], unchanged: 0, gone: [] };
  const received = new Set<string>();
  for (const imported of events) {
    const id = storedEventId(source, imported.sourceId);
    received.add(id);
    const contentHash = await fingerprint(imported);
    const previous = stored.get(id);
    if (previous === undefined) changes.added.push({ imported, contentHash });
    else if (previous !== contentHash) changes.updated.push({ imported, contentHash });
    else changes.unchanged++;
  }
  changes.gone = [...stored.keys()].filter((id) => !received.has(id));
  return changes;
}

function sourceOf(input: unknown): string {
  const source = (input as { source?: unknown } | null)?.source;
  return typeof source === "string" && source.length <= 60 ? source : "unknown";
}

function describeIssue(issue: { path: PropertyKey[]; message: string }): string {
  return `${issue.path.join(".") || "batch"}: ${issue.message}`;
}
