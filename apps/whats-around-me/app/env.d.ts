// Secrets are not declared in wrangler.json (they never live in the repo), so we type them here.
// Local: .dev.vars · online: `wrangler secret put <NAME>`. What each one is and where to get it: docs/accounts-setup.md.
interface Env {
  /** Signs sessions and email links. Required. */
  BETTER_AUTH_SECRET?: string;

  /** SMTP account that sends the emails (test phase: Gmail with an app password). Without it, emails go to /dev/mailbox locally. */
  SMTP_HOST?: string;
  SMTP_PORT?: string;
  SMTP_USERNAME?: string;
  SMTP_PASSWORD?: string;

  /** "Continue with Google" / "Continue with Microsoft". Each button appears only when its keys are set. */
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  MICROSOFT_CLIENT_ID?: string;
  MICROSOFT_CLIENT_SECRET?: string;

  /** Accounts that approve the events people publish (/review), comma separated. Without it nobody can. */
  REVIEWER_EMAILS?: string;

  /** Optional event source. */
  TICKETMASTER_API_KEY?: string;
}
