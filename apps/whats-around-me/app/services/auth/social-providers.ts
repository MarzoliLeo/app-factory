import type { BetterAuthOptions } from "better-auth";

/** Sign-in with an existing Google or Microsoft account. Their own two-step verification protects it. */
export type SocialProvider = "google" | "microsoft";

/** Better Auth's own shape for the social providers settings. */
export type SocialProvidersConfig = NonNullable<BetterAuthOptions["socialProviders"]>;

/** Profiles stay anonymous: from Google / Microsoft we keep only the (already verified) email. */
const anonymousProfile = () => ({ name: "", image: undefined });

/**
 * Turns on only the providers whose keys are configured, so the app works (email only) without them.
 * Keys come from the Google Cloud console and Microsoft Entra: see docs/accounts-setup.md.
 */
export function socialProvidersFromEnv(env: Env): SocialProvidersConfig {
  const config: SocialProvidersConfig = {};
  if (env.GOOGLE_CLIENT_ID && env.GOOGLE_CLIENT_SECRET) {
    config.google = {
      clientId: env.GOOGLE_CLIENT_ID,
      clientSecret: env.GOOGLE_CLIENT_SECRET,
      mapProfileToUser: anonymousProfile,
    };
  }
  if (env.MICROSOFT_CLIENT_ID && env.MICROSOFT_CLIENT_SECRET) {
    // "common": personal Microsoft accounts (Outlook, Hotmail) and work or school accounts.
    config.microsoft = {
      clientId: env.MICROSOFT_CLIENT_ID,
      clientSecret: env.MICROSOFT_CLIENT_SECRET,
      tenantId: "common",
      mapProfileToUser: anonymousProfile,
    };
  }
  return config;
}

export function enabledSocialProviders(config: SocialProvidersConfig): SocialProvider[] {
  return (["google", "microsoft"] as const).filter((name) => config[name] !== undefined);
}

export function isSocialProvider(value: unknown): value is SocialProvider {
  return value === "google" || value === "microsoft";
}
