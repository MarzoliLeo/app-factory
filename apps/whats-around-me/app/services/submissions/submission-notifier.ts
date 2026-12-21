import { publishedEventUrl } from "../../models/event-submission";
import type { Email, Mailer } from "../mail/mailer";
import { approvedEmail, rejectedEmail, takenOfflineEmail, waitingEmail } from "../mail/submission-emails";
import type { ReviewedSubmission, SubmissionRepository } from "./submission-repository";

const HOUR_MS = 60 * 60 * 1000;

/** The emails about submissions. A failed email is logged and never undoes what the reviewer decided. */
export class SubmissionNotifier {
  constructor(
    private readonly mailer: Mailer,
    private readonly siteUrl: string,
    /** Keeps the work going after the page has answered (Cloudflare's waitUntil). */
    private readonly inBackground: (work: Promise<void>) => void,
  ) {}

  approved(submission: ReviewedSubmission): void {
    this.inBackground(this.send(approvedEmail(submission, publishedEventUrl(this.siteUrl, submission.id, submission.details))));
  }

  rejected(submission: ReviewedSubmission, reason: string): void {
    this.inBackground(this.send(rejectedEmail(submission, reason, this.siteUrl)));
  }

  takenOffline(submission: ReviewedSubmission, reason: string): void {
    this.inBackground(this.send(takenOfflineEmail(submission, reason, this.siteUrl)));
  }

  /**
   * Hourly (Cron Trigger): one email to the reviewers if events arrived in the last hour, however many. One for each
   * event would let anyone use up the emails the app can send in a day (about 500), the ones for signing up included.
   */
  async tellReviewers(reviewers: string[], submissions: Pick<SubmissionRepository, "waitingSince">, now: Date): Promise<void> {
    if (reviewers.length === 0) return;
    const arrived = await submissions.waitingSince(new Date(now.getTime() - HOUR_MS));
    if (arrived === 0) return;
    for (const to of reviewers) await this.send(waitingEmail(to, arrived, this.siteUrl));
  }

  private async send(email: Email): Promise<void> {
    try {
      await this.mailer.send(email);
    } catch (error) {
      console.error("Submission email failed", email.subject, error);
    }
  }
}
