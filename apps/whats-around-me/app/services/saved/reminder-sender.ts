import { dayIn } from "../../models/time-zone";
import type { Mailer } from "../mail/mailer";
import { reminderEmail } from "../mail/reminder-email";
import type { SavedEventRepository } from "./saved-event-repository";

/**
 * At most this many emails per run. The run is hourly and the Gmail account sends about 500 emails a day:
 * 20 × 24 = 480. What is left goes out at the next run.
 */
const MAX_EMAILS_PER_RUN = 20;

/** Sends the reminders whose moment has come, once each. Runs every hour (Cron Trigger → server/worker.ts). */
export class ReminderSender {
  constructor(
    private readonly saved: SavedEventRepository,
    private readonly mailer: Mailer,
    /** Public address of the site, for the link to the saved events. */
    private readonly siteUrl: string,
  ) {}

  async run(now: Date): Promise<{ sent: number; failed: number }> {
    const due = await this.saved.dueReminders(now, MAX_EMAILS_PER_RUN);
    let sent = 0;
    let failed = 0;
    for (const reminder of due) {
      const today = dayIn(now, reminder.timeZone);
      if (reminder.day < today) {
        // The event has passed for the user (an email that kept failing): it can no longer help.
        await this.saved.removeReminder(reminder.userId, reminder.event.id);
        continue;
      }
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
