import type { Mailer } from "../mail/mailer";
import { reminderEmail } from "../mail/reminder-email";
import type { SavedEventRepository } from "./saved-event-repository";

/**
 * At most this many emails per run. A scheduled run on the free Workers plan can open about 50 outgoing
 * connections, and the Gmail account sends about 500 emails a day: what is left goes out at the next run.
 */
const MAX_EMAILS_PER_RUN = 40;

/** Sends the reminders due today, once each. Runs every morning (Cron Trigger → server/worker.ts). */
export class ReminderSender {
  constructor(
    private readonly saved: SavedEventRepository,
    private readonly mailer: Mailer,
    /** Public address of the site, for the link to the saved events. */
    private readonly siteUrl: string,
  ) {}

  async run(today: string): Promise<{ sent: number; failed: number }> {
    await this.saved.removeExpiredReminders(today);
    const due = await this.saved.dueReminders(today, MAX_EMAILS_PER_RUN);
    let sent = 0;
    let failed = 0;
    for (const reminder of due) {
      try {
        await this.mailer.send(reminderEmail(reminder, today, this.siteUrl));
        await this.saved.removeReminder(reminder.userId, reminder.event.id);
        sent++;
      } catch (error) {
        // Left in place: the next run tries again while the event has not passed.
        console.error("Reminder email failed", reminder.event.id, error);
        failed++;
      }
    }
    return { sent, failed };
  }
}
