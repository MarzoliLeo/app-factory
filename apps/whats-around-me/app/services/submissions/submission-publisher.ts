import { ORGANISER_SOURCE, submissionEventId, type Submission } from "../../models/event-submission";
import type { IllustrationAssigner } from "../illustrations/illustration-assigner";
import type { DuplicateHider } from "../import/duplicate-hider";
import { fingerprint } from "../import/event-fingerprint";
import type { ImportRunRepository } from "../import/import-run-repository";
import type { StoredEventRepository } from "../import/stored-event-repository";
import { toEvent } from "./submission-event-mapper";

/**
 * Puts an approved submission among the events of the search, and takes it out. Each change is logged like an import
 * run: that is what tells the search cache that the events changed (event-data-version.ts).
 */
export class SubmissionPublisher {
  constructor(
    private readonly events: StoredEventRepository,
    private readonly duplicates: DuplicateHider,
    /** The image shown when the author gave no picture. */
    private readonly illustrations: Pick<IllustrationAssigner, "assignMissing">,
    private readonly runs: ImportRunRepository,
    /** Address of the site, for the page of the events without a link of their own. */
    private readonly origin: string,
    /** Tells the search of this server to look again now; the other servers notice within a minute (EventDataVersion). */
    private readonly onChange: () => void,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async publish(submission: Submission): Promise<void> {
    const { imported, organiser } = toEvent(submission, this.origin);
    await this.events.write(ORGANISER_SOURCE, [{ imported, organiser, adultsOnly: submission.details.adultsOnly, contentHash: await fingerprint(imported) }]);
    await this.duplicates.hideAround([imported]);
    await this.illustrations.assignMissing(ORGANISER_SOURCE);
    await this.log({ received: 1, added: 1, removed: 0 });
  }

  async remove(submissionId: string): Promise<void> {
    await this.events.remove([submissionEventId(submissionId)]);
    await this.log({ received: 0, added: 0, removed: 1 });
  }

  private async log(change: { received: number; added: number; removed: number }): Promise<void> {
    const at = this.now();
    await this.runs.record({ source: ORGANISER_SOURCE, startedAt: at, finishedAt: at, status: "ok", updated: 0, unchanged: 0, ...change });
    this.onChange();
  }
}
