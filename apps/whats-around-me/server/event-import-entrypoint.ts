// The door the importers use to send events to the app. It has no web address: only Workers of the same Cloudflare
// account that declare a service binding to it can call it (the importers' Worker, repository whats-around-me-data).
// The call goes from Worker to Worker inside Cloudflare, without internet, tokens or HTTP.

import { WorkerEntrypoint } from "cloudflare:workers";
import type { EventImportApi, ImportResult, ImportRunSummary } from "whats-around-me-event-contract";

import { createEventImportService } from "../app/services/container";

export class EventImport extends WorkerEntrypoint<Env> implements EventImportApi {
  /** Everything one importer found in one run (an ImportBatch); checked here, never trusted. */
  save(batch: unknown): Promise<ImportResult> {
    return createEventImportService(this.env).save(batch);
  }

  /** The importer could not read its source even after retrying. */
  reportFailure(source: string, message: string): Promise<void> {
    return createEventImportService(this.env).reportFailure(String(source), String(message));
  }

  /** The latest run of every source, for the morning check of sources that stopped. */
  async latestRuns(): Promise<ImportRunSummary[]> {
    const runs = await createEventImportService(this.env).latestRuns();
    return runs.map(({ source, startedAt, status, received, message }) => ({ source, startedAt, status, received, message }));
  }
}
