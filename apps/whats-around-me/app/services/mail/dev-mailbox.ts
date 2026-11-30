import type { Email, Mailer } from "./mailer";

export interface DeliveredEmail extends Email {
  sentAt: string;
}

/** Shared by every request of the local server, so the mailbox page can show what was "sent". */
const outbox: DeliveredEmail[] = [];
const MAX_KEPT = 50;

/**
 * Local development only: nothing leaves the computer. Emails are printed in the terminal
 * and listed at http://localhost:5173/dev/mailbox, so sign-up can be tested without a mail provider.
 */
export class DevMailbox implements Mailer {
  async send(email: Email): Promise<void> {
    outbox.unshift({ ...email, sentAt: new Date().toISOString() });
    outbox.length = Math.min(outbox.length, MAX_KEPT);
    console.info(`[dev mailbox] to ${email.to}: ${email.subject}\n${email.text}`);
  }

  static messages(): readonly DeliveredEmail[] {
    return outbox;
  }
}
