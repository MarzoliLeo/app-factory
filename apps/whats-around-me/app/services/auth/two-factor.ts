import type { AuthEndpointResult } from "./auth-endpoint";

/** Errors of the two-step verification; the texts live in app/i18n (auth.twoFactor.errors). */
export type TwoFactorError = "invalidCode" | "expired" | "locked" | "tooManyAttempts" | "wrongPassword" | "generic";

/** The 6 digits of an authenticator app; spaces are allowed, as apps show "123 456". Null when it is not that. */
export function parseAppCode(form: FormData): string | null {
  const code = String(form.get("code") ?? "").replace(/\s/g, "");
  return /^\d{6}$/.test(code) ? code : null;
}

/** A backup code, "AbCdE-12345" (Better Auth's shape), with or without the dash. Null when it is not that. */
export function parseBackupCode(form: FormData): string | null {
  const code = String(form.get("code") ?? "").replace(/\s/g, "");
  const match = /^([A-Za-z0-9]{5})-?([A-Za-z0-9]{5})$/.exec(code);
  return match ? `${match[1]}-${match[2]}` : null;
}

const ERROR_BY_CODE: Record<string, TwoFactorError> = {
  INVALID_CODE: "invalidCode",
  INVALID_BACKUP_CODE: "invalidCode",
  INVALID_TWO_FACTOR_COOKIE: "expired",
  TOO_MANY_ATTEMPTS_REQUEST_NEW_CODE: "expired",
  ACCOUNT_TEMPORARILY_LOCKED: "locked",
  INVALID_PASSWORD: "wrongPassword",
};

/** What to tell the person when Better Auth refused a code or a password. */
export function twoFactorError(result: Extract<AuthEndpointResult, { ok: false }>): TwoFactorError {
  const known = ERROR_BY_CODE[result.code ?? ""];
  if (known) return known;
  if (result.status === 429) return "tooManyAttempts";
  console.error("Two-step verification failed", result);
  return "generic";
}
