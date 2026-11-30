/** Errors shown next to the form; the texts live in app/i18n (auth.errors). */
export type CredentialsError =
  | "social"
  | "invalidEmail"
  | "passwordLength"
  | "invalidCredentials"
  | "emailNotVerified"
  | "tooManyAttempts"
  | "generic";

export const PASSWORD_MIN_LENGTH = 10;
export const PASSWORD_MAX_LENGTH = 128;

/** Simple shape check; the real proof that an address works is the verification email. */
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type ParsedCredentials = { ok: true; email: string; password: string } | { ok: false; error: CredentialsError; email: string };

/** Reads and checks email and password from a submitted form, before anything reaches the database. */
export function parseCredentials(form: FormData): ParsedCredentials {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!EMAIL_PATTERN.test(email) || email.length > 254) return { ok: false, error: "invalidEmail", email };
  if (password.length < PASSWORD_MIN_LENGTH || password.length > PASSWORD_MAX_LENGTH) {
    return { ok: false, error: "passwordLength", email };
  }
  return { ok: true, email, password };
}
