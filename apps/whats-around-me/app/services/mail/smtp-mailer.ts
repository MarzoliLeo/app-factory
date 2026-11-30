import { WorkerMailer } from "worker-mailer";

import type { Email, Mailer } from "./mailer";

export interface SmtpSettings {
  host: string;
  port: number;
  username: string;
  password: string;
  /** Shown as the sender, e.g. "What's around me?". The address is the SMTP username. */
  fromName: string;
}

/**
 * Sends real emails through an SMTP server, over Cloudflare's TCP sockets.
 * Free option for the test phase: a Gmail account with an app password (limit about 500 emails a day).
 * When the app has its own domain, a dedicated provider (Resend) replaces it behind the same Mailer interface.
 */
export class SmtpMailer implements Mailer {
  constructor(private readonly settings: SmtpSettings) {}

  async send(email: Email): Promise<void> {
    const { host, port, username, password, fromName } = this.settings;
    await WorkerMailer.send(
      {
        host,
        port,
        // Port 465 is encrypted from the first byte; other ports upgrade with STARTTLS.
        secure: port === 465,
        startTls: port !== 465,
        credentials: { username, password },
        authType: "plain",
      },
      { from: { name: fromName, email: username }, to: email.to, subject: email.subject, text: email.text },
    );
  }
}
