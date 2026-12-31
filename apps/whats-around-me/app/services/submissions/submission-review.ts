import type { FeaturedEvents } from "../featured/featured-events";
import { without, type PictureStore } from "../pictures/picture-store";
import type { SubmissionNotifier } from "./submission-notifier";
import type { SubmissionPublisher } from "./submission-publisher";
import type { ReviewedSubmission, SubmissionRepository } from "./submission-repository";

/** "changed": the author sent another version, or deleted it, after the reviewer opened the page. Nothing is done. */
export type ReviewResult = "done" | "changed";

/** What the reviewer can do: approve, send back, take offline. Who the reviewer is: reviewers.ts. */
export class SubmissionReview {
  constructor(
    private readonly submissions: SubmissionRepository,
    private readonly pictures: PictureStore,
    private readonly publisher: SubmissionPublisher,
    private readonly notifier: SubmissionNotifier,
    private readonly featured: Pick<FeaturedEvents, "approved">,
    private readonly now: () => Date = () => new Date(),
  ) {}

  waiting(): Promise<ReviewedSubmission[]> {
    return this.submissions.waiting();
  }

  online(): Promise<ReviewedSubmission[]> {
    return this.submissions.online();
  }

  /**
   * `seenAt`: when the version on the reviewer's screen was sent, so only what they read can go online.
   * `adultsOnly`: the reviewer has the last word on it, whatever the author ticked.
   */
  async approve(id: string, seenAt: Date, adultsOnly: boolean): Promise<ReviewResult> {
    const found = await this.submissions.findWithAuthor(id);
    if (found?.submittedAt.getTime() !== seenAt.getTime()) return "changed";
    const submission = { ...found, details: { ...found.details, adultsOnly } };
    const approved = { details: submission.details, status: "approved", publishedAt: this.now(), publishedPictures: submission.pictures, rejectionReason: null } as const;
    if (!(await this.submissions.answer(id, seenAt, approved))) return "changed";
    try {
      await this.featured.approved(id, { firstTime: found.publishedAt === null, adultsOnly });
      await this.publisher.publish(submission);
    } catch (error) {
      // Not online: back to the queue, instead of telling the author that it is.
      const { publishedAt, publishedPictures } = submission;
      await this.submissions.set(id, { status: "pending", publishedAt, publishedPictures });
      throw error;
    }
    await this.dropReplacedPictures(submission);
    this.notifier.approved(submission);
    return "done";
  }

  /** Sends it back with a reason. If an earlier version is online, it stays there. */
  async reject(id: string, seenAt: Date, reason: string): Promise<ReviewResult> {
    const submission = await this.submissions.findWithAuthor(id);
    if (!submission || !(await this.submissions.answer(id, seenAt, { status: "rejected", rejectionReason: reason }))) return "changed";
    this.notifier.rejected(submission, reason);
    return "done";
  }

  /** Takes an event that is online out of the search, at once. */
  async takeOffline(id: string, reason: string): Promise<ReviewResult> {
    const submission = await this.submissions.findWithAuthor(id);
    if (!submission?.publishedAt) return "changed";
    await this.publisher.remove(id);
    await this.submissions.set(id, { status: "rejected", rejectionReason: reason, publishedAt: null, publishedPictures: [] });
    await this.dropReplacedPictures(submission);
    this.notifier.takenOffline(submission, reason);
    return "done";
  }

  /** The pictures that were online and that the latest version no longer has. */
  private async dropReplacedPictures({ pictures, publishedPictures }: ReviewedSubmission): Promise<void> {
    await this.pictures.remove(without(publishedPictures, pictures));
  }
}
