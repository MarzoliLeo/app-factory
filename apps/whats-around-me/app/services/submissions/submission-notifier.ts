import { publishedEventUrl } from "../../models/event-submission";
import type { Email, Mailer } from "../mail/mailer";
import { approvedEmail, arrivedEmail, rejectedEmail, reportedEmail, takenOfflineEmail, waitingEmail } from "../mail/submission-emails";
import type { ReviewRepository } from "../reviews/review-repository";
import type { ReviewedSubmission, SubmissionRepository } from "./submission-repository";

const HOUR_MS = 60 * 60 * 1000;
/** After an email about a new event, the next ones wait for the hourly summary. */
const QUIET_MS = 30 * 60 * 1000;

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
   * Right after an event is sent: an email to the reviewers at once, if it is the only one of the last half hour.
   * An email for every event would let anyone use up the emails the app can send in a day (about 500), the ones for
   * signing up included: the others of a busy half hour are in the hourly summary.
   */
  arrived(title: string, reviewers: string[], submissions: Pick<SubmissionRepository, "waitingSince">, now: Date): void {
    this.inBackground(
      (async () => {
        if (reviewers.length === 0 || (await submissions.waitingSince(new Date(now.getTime() - QUIET_MS))) !== 1) return;
        for (const to of reviewers) await this.send(arrivedEmail(to, title, this.siteUrl));
      })(),
    );
  }

  /**
   * Hourly (Cron Trigger): one email if more than one event arrived in the last hour, however many. A single one
   * already had its own email; with several, some may have waited for this summary.
   */
  async tellReviewers(reviewers: string[], submissions: Pick<SubmissionRepository, "waitingSince">, now: Date): Promise<void> {
    if (reviewers.length === 0) return;
    const arrived = await submissions.waitingSince(new Date(now.getTime() - HOUR_MS));
    if (arrived < 2) return;
    for (const to of reviewers) await this.send(waitingEmail(to, arrived, this.siteUrl));
  }

  /** Hourly too: one email when some reviews were reported in the last hour. */
  async tellAboutReports(reviewers: string[], reviews: Pick<ReviewRepository, "reportedSince">, now: Date): Promise<void> {
    if (reviewers.length === 0) return;
    const reported = await reviews.reportedSince(new Date(now.getTime() - HOUR_MS));
    if (reported === 0) return;
    for (const to of reviewers) await this.send(reportedEmail(to, reported, this.siteUrl));
  }

  private async send(email: Email): Promise<void> {
    try {
      await this.mailer.send(email);
    } catch (error) {
      console.error("Submission email failed", email.subject, error);
    }
  }
}
