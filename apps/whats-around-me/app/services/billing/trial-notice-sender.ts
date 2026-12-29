import { TRIAL_NOTICE_DAYS } from "../../models/plan";
import type { Mailer } from "../mail/mailer";
import { trialEndingEmail } from "../mail/trial-ending-email";
import type { SubscriptionRepository } from "./subscription-repository";

const DAY_MS = 24 * 60 * 60 * 1000;
/** With the reminders (ReminderSender) it stays under what the Gmail account can send. */
const MAX_EMAILS_PER_RUN = 10;

/** Tells people that the free days are about to end, once each, in time to cancel. Runs every hour. */
export class TrialNoticeSender {
  constructor(
    private readonly subscriptions: SubscriptionRepository,
    private readonly mailer: Mailer,
    private readonly siteUrl: string,
  ) {}

  async run(now: Date): Promise<void> {
    const by = new Date(now.getTime() + TRIAL_NOTICE_DAYS * DAY_MS);
    for (const trial of await this.subscriptions.endingTrials(now, by, MAX_EMAILS_PER_RUN)) {
      try {
        await this.mailer.send(trialEndingEmail(trial, this.siteUrl));
        await this.subscriptions.markTold(trial.userId, now);
      } catch (error) {
        // Not marked: the next run tries again.
        console.error("Trial email failed", error);
      }
    }
  }
}
