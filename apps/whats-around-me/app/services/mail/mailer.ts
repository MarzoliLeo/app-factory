export interface Email {
  to: string;
  subject: string;
  text: string;
}

/** Sends emails. One implementation per environment: a local mailbox now, a real provider when published. */
export interface Mailer {
  send(email: Email): Promise<void>;
}
