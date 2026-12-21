import type { CurrentUser } from "../auth/current-user";

/** Who approves the events: the accounts listed in REVIEWER_EMAILS (comma separated). Without it, nobody can. */
export class Reviewers {
  readonly emails: string[];

  constructor(list: string | undefined) {
    this.emails = (list ?? "").split(",").map(normalised).filter(Boolean);
  }

  /** Signing in requires a confirmed email, so the address in the session proves whose it is. */
  includes(user: CurrentUser | null): boolean {
    return user !== null && this.emails.includes(normalised(user.email));
  }
}

const normalised = (email: string) => email.trim().toLowerCase();
