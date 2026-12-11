// Composition root: the only place that knows which concrete classes are used and how they are wired.
// Everything else receives its dependencies through the constructor (dependency injection),
// so swapping a source, a cache or a geocoder means changing this file only.

import { createAuth, type Auth } from "./auth/auth";
import { createDatabase } from "./database/database";
import { EventSearchService } from "./events/event-search-service";
import type { EventProvider } from "./events/event-provider";
import { EmiliaRomagnaTourismProvider } from "./events/providers/emilia-romagna-tourism/emilia-romagna-tourism-provider";
import { ErtClient } from "./events/providers/emilia-romagna-tourism/ert-client";
import { ErtEventMapper } from "./events/providers/emilia-romagna-tourism/ert-event-mapper";
import { TicketmasterClient } from "./events/providers/ticketmaster/ticketmaster-client";
import { TicketmasterEventMapper } from "./events/providers/ticketmaster/ticketmaster-event-mapper";
import { TicketmasterProvider } from "./events/providers/ticketmaster/ticketmaster-provider";
import { FindEventsUseCase } from "./find-events-use-case";
import { CircuitBreakerGeocoder, type CircuitBreakerState } from "./geo/circuit-breaker-geocoder";
import { FallbackGeocoder } from "./geo/fallback-geocoder";
import type { Geocoder } from "./geo/geocoder";
import { NominatimGeocoder } from "./geo/nominatim-geocoder";
import { PhotonGeocoder } from "./geo/photon-geocoder";
import { ErrorLogger } from "./logging/error-logger";
import { ReminderSender } from "./saved/reminder-sender";
import { SavedEventRepository } from "./saved/saved-event-repository";
import { TravelTimeEstimator } from "./geo/travel-time-estimator";
import { CachedJsonFetcher } from "./http/cached-json-fetcher";
import { FetchJsonFetcher, type JsonFetcher } from "./http/json-fetcher";
import { MemoryCachedJsonFetcher, type MemoryCacheStore } from "./http/memory-cached-json-fetcher";
import { DevMailbox } from "./mail/dev-mailbox";
import type { Mailer } from "./mail/mailer";
import { SmtpMailer } from "./mail/smtp-mailer";
import { enabledSocialProviders, socialProvidersFromEnv, type SocialProvider } from "./auth/social-providers";

const USER_AGENT = "whats-around-me/0.1";
const SIX_HOURS = 6 * 60 * 60;
/**
 * The regional feed sends all its events (~630 KB) in one answer that takes 3 s from here and sometimes more than 6 s
 * from Cloudflare: with the default 6 s limit, visitors landing on a fresh server got an empty list (2026-12-11).
 * It is fetched at most once per server instance every six hours, so waiting longer once is the right trade.
 */
const REGIONAL_FEED_TIMEOUT_MS = 20_000;
/** Places do not move: cache geocoding for a long time, as the free services ask. */
const THIRTY_DAYS = 30 * 24 * 60 * 60;

// State that must outlive a single request lives at module level: it lasts as long as the server instance.
const memoryCache: MemoryCacheStore = new Map();
const geocoderCircuits: CircuitBreakerState = new Map();
const errorLogger = new ErrorLogger();

export function createErrorLogger(): ErrorLogger {
  return errorLogger;
}

/** Accounts for this request. The site address comes from the request, so it works locally and online. */
export function createAuthService(env: Env, request: Request): Auth {
  if (!env.BETTER_AUTH_SECRET) {
    throw new Error("BETTER_AUTH_SECRET is missing: see 'Avvio in locale' in the README");
  }
  return createAuth({
    database: createDatabase(env.DB),
    secret: env.BETTER_AUTH_SECRET,
    baseURL: new URL(request.url).origin,
    mailer: createMailer(env),
    socialProviders: socialProvidersFromEnv(env),
  });
}

/** Which Google / Microsoft buttons to show on the sign-in pages. */
export function availableSocialProviders(env: Env): SocialProvider[] {
  return enabledSocialProviders(socialProvidersFromEnv(env));
}

/**
 * Real emails when an SMTP account is configured (locally too, to test the full flow).
 * Otherwise: the dev mailbox locally, and a loud error online, so a missing setting is never silent.
 */
function createMailer(env: Env): Mailer {
  // Automated tests never send real emails.
  if (import.meta.env.MODE === "e2e") return new DevMailbox();
  if (env.SMTP_USERNAME && env.SMTP_PASSWORD) {
    return new SmtpMailer({
      host: env.SMTP_HOST ?? "smtp.gmail.com",
      port: Number(env.SMTP_PORT ?? 465),
      username: env.SMTP_USERNAME,
      password: env.SMTP_PASSWORD,
      fromName: "What's around me?",
    });
  }
  if (import.meta.env.DEV) return new DevMailbox();
  return {
    send: async () => {
      throw new Error("No email account configured: set SMTP_USERNAME and SMTP_PASSWORD");
    },
  };
}

export function createSavedEventRepository(env: Env): SavedEventRepository {
  return new SavedEventRepository(createDatabase(env.DB));
}

/** Locally the links in the reminder emails point to the dev server, online to the published site. */
export function createReminderSender(env: Env): ReminderSender {
  const siteUrl = import.meta.env.DEV ? "http://localhost:5173" : env.SITE_URL;
  return new ReminderSender(createSavedEventRepository(env), createMailer(env), siteUrl);
}

export function createFindEventsUseCase(env: Env): FindEventsUseCase {
  const http = new FetchJsonFetcher(USER_AGENT);
  const slowHttp = new FetchJsonFetcher(USER_AGENT, REGIONAL_FEED_TIMEOUT_MS);
  const events = new EventSearchService(createProviders(env, http, slowHttp), new TravelTimeEstimator());
  return new FindEventsUseCase(createGeocoder(http), events);
}

/** Two cache layers: server memory first, then the Cloudflare cache (works on custom domains), then the network. */
function cached(http: JsonFetcher, ttlSeconds: number): JsonFetcher {
  return new MemoryCachedJsonFetcher(new CachedJsonFetcher(http, ttlSeconds), ttlSeconds, memoryCache);
}

/** Photon first (no hard rate limit); Nominatim when Photon is down or slow (max 1 request/second). */
function createGeocoder(http: JsonFetcher): Geocoder {
  const cachedHttp = cached(http, THIRTY_DAYS);
  return new FallbackGeocoder([
    new CircuitBreakerGeocoder("photon", new PhotonGeocoder(cachedHttp), geocoderCircuits),
    new CircuitBreakerGeocoder("nominatim", new NominatimGeocoder(cachedHttp), geocoderCircuits),
  ]);
}

function createProviders(env: Env, http: JsonFetcher, slowHttp: JsonFetcher): EventProvider[] {
  const providers: EventProvider[] = [
    new EmiliaRomagnaTourismProvider(new ErtClient(cached(slowHttp, SIX_HOURS)), new ErtEventMapper()),
  ];
  if (env.TICKETMASTER_API_KEY) {
    const client = new TicketmasterClient(http, env.TICKETMASTER_API_KEY);
    providers.push(new TicketmasterProvider(client, new TicketmasterEventMapper()));
  }
  return providers;
}
