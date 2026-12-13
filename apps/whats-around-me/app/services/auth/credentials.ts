/** Errors shown next to the form; the texts live in app/i18n (auth.errors). */
export type CredentialsError =
  | "social"
  | "invalidEmail"
  | "passwordLength"
  | "invalidCredentials"
  | "emailNotVerified"
  | "tooManyAttempts"
  | "invalidResetLink"
  | "generic";

export const PASSWORD_MIN_LENGTH = 10;
export const PASSWORD_MAX_LENGTH = 128;

/** Simple shape check; the real proof that an address works is the verification email. */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type ParsedCredentials = { ok: true; email: string; password: string } | { ok: false; error: CredentialsError; email: string };

/** The email of a form, normalised; null when it is not shaped like an address. */
export function parseEmail(form: FormData): { email: string; valid: boolean } {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  return { email, valid: EMAIL_PATTERN.test(email) && email.length <= 254 };
}

/** A new password of an accepted length, or null. */
export function parsePassword(form: FormData): string | null {
  const password = String(form.get("password") ?? "");
  return password.length >= PASSWORD_MIN_LENGTH && password.length <= PASSWORD_MAX_LENGTH ? password : null;
}

/** Reads and checks email and password from a submitted form, before anything reaches the database. */
export function parseCredentials(form: FormData): ParsedCredentials {
  const { email, valid } = parseEmail(form);
  if (!valid) return { ok: false, error: "invalidEmail", email };
  const password = parsePassword(form);
  if (password === null) return { ok: false, error: "passwordLength", email };
  return { ok: true, email, password };
}
