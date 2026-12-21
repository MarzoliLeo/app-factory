import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { twoFactor } from "better-auth/plugins";

import { localeFromRequest } from "../../i18n/locale-cookie";
import type { Database } from "../database/database";
import * as schema from "../database/schema";
import type { Mailer } from "../mail/mailer";
import type { SocialProvidersConfig } from "./social-providers";
import { passwordResetEmail } from "../mail/password-reset-email";
import { verificationEmail } from "../mail/verification-email";

const ONE_DAY_SECONDS = 24 * 60 * 60;
const ONE_HOUR_SECONDS = 60 * 60;

export interface AuthOptions {
  database: Database;
  /** Signs session cookies and tokens. Long random string, different per environment, never in the repository. */
  secret: string;
  /** Public address of the site, e.g. http://localhost:5173 or https://whatsaroundme.app-factory.ch */
  baseURL: string;
  mailer: Mailer;
  /** Google / Microsoft sign-in, only the configured ones. */
  socialProviders: SocialProvidersConfig;
}

/**
 * Accounts with Better Auth (https://better-auth.com): email and password with a verified email,
 * or an existing Google / Microsoft account; one-year sessions.
 *
 * Security choices:
 * - passwords are stored only as a slow hash (scrypt), never in clear;
 * - no sign-in until the email address is verified;
 * - a forgotten password is replaced through a one-hour, single-use link by email; every open session is then closed;
 * - few attempts allowed per minute on sign-in and sign-up, counted per IP address in the database;
 * - optional two-step verification for those who sign in with a password: a 6-digit code from an authenticator app
 *   (Google Authenticator, Apple Passwords, 1Password…), or one of 10 single-use backup codes. Secret and codes are
 *   stored encrypted; after 10 wrong codes in a row the account waits 15 minutes. Google and Microsoft accounts use the
 *   protection of those accounts instead;
 * - session cookies are HttpOnly, SameSite=Lax and Secure on HTTPS.
 */
export function createAuth({ database, secret, baseURL, mailer, socialProviders }: AuthOptions) {
  return betterAuth({
    baseURL,
    secret,
    database: drizzleAdapter(database, { provider: "sqlite", schema }),

    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      minPasswordLength: 10,
      maxPasswordLength: 128,
      autoSignIn: false,
      resetPasswordTokenExpiresIn: ONE_HOUR_SECONDS,
      revokeSessionsOnPasswordReset: true,
      async sendResetPassword({ user, url }, request) {
        const locale = request ? await localeFromRequest(request) : "en";
        await mailer.send(passwordResetEmail(user.email, url, locale));
      },
    },

    socialProviders,

    emailVerification: {
      sendOnSignUp: true,
      // Someone who never clicked the first link gets a new one when trying to sign in.
      sendOnSignIn: true,
      autoSignInAfterVerification: true,
      expiresIn: ONE_HOUR_SECONDS,
      async sendVerificationEmail({ user, url }, request) {
        const locale = request ? await localeFromRequest(request) : "en";
        await mailer.send(verificationEmail(user.email, url, locale));
      },
    },

    // "Log in once and never again": a year, renewed every day the app is used.
    // The session is also kept, signed, in a cookie for 5 minutes: pages do not read the database to know who is
    // signed in. Signing out deletes it at once; a session revoked elsewhere stays usable for those 5 minutes at most.
    session: {
      expiresIn: 365 * ONE_DAY_SECONDS,
      updateAge: ONE_DAY_SECONDS,
      cookieCache: { enabled: true, maxAge: 5 * 60 },
    },

    rateLimit: {
      enabled: true,
      storage: "database",
      modelName: "rateLimit",
      window: 60,
      max: 60,
      customRules: {
        "/sign-in/email": { window: 60, max: 5 },
        "/sign-up/email": { window: 60, max: 3 },
        "/send-verification-email": { window: 60, max: 3 },
        "/request-password-reset": { window: 60, max: 3 },
        "/reset-password": { window: 60, max: 5 },
      },
    },

    plugins: [
      twoFactor({
        issuer: "What's around me?",
        backupCodeOptions: { amount: 10, storeBackupCodes: "encrypted" },
        accountLockout: { enabled: true, maxFailedAttempts: 10, durationSeconds: 15 * 60 },
      }),
    ],

    advanced: {
      // Cloudflare puts the visitor's real IP address in this header.
      ipAddress: { ipAddressHeaders: ["cf-connecting-ip", "x-forwarded-for"] },
    },
  });
}

export type Auth = ReturnType<typeof createAuth>;
