// Composition root: the only place that knows which concrete classes are used and how they are wired.
// Everything else receives its dependencies through the constructor (dependency injection),
// so swapping a source, a cache or a geocoder means changing this file only.

import { AccountSecurityRepository } from "./auth/account-security";
import { AgeCheck } from "./auth/age-check";
import { createAuth, type Auth } from "./auth/auth";
import { createDatabase } from "./database/database";
import { CalendarLinks } from "./calendar/calendar-links";
import { CachedEventFinder, type SearchResultStore } from "./events/cached-event-finder";
import type { EventFinder } from "./events/event-finder";
import { EventDataVersion, type DataVersionState } from "./events/event-data-version";
import { EventSearchService } from "./events/event-search-service";
import { StoredEventProvider } from "./events/stored-event-provider";
import type { CurrentUser } from "./auth/current-user";
import { Billing } from "./billing/billing";
import type { PaymentGateway } from "./billing/payment-gateway";
import { PaymentLog } from "./billing/payment-log";
import { SimulatedGateway } from "./billing/simulated-gateway";
import { SubscriptionRepository } from "./billing/subscription-repository";
import { LegalAcceptances } from "./legal/legal-acceptances";
import { PlanRepository } from "./plans/plan-repository";
import { PromoCodes } from "./promotions/promo-codes";
import { TrialNoticeSender } from "./billing/trial-notice-sender";
import { FeaturedEvents } from "./featured/featured-events";
import { AccountPlaces } from "./search/allowance/account-places";
import { PlaceAllowance } from "./search/allowance/place-allowance";
import { VisitorPlaces } from "./search/allowance/visitor-places";
import { PLAN_LIMITS, type Plan } from "../models/plan";
import type { EventProvider } from "./events/event-provider";
import { TicketmasterClient } from "./events/providers/ticketmaster/ticketmaster-client";
import { TicketmasterEventMapper } from "./events/providers/ticketmaster/ticketmaster-event-mapper";
import { TicketmasterProvider } from "./events/providers/ticketmaster/ticketmaster-provider";
import { FindEventsUseCase } from "./find-events-use-case";
import { CircuitBreakerGeocoder, type CircuitBreakerState } from "./geo/circuit-breaker-geocoder";
import { FallbackGeocoder } from "./geo/fallback-geocoder";
import type { Geocoder } from "./geo/geocoder";
import { NominatimGeocoder } from "./geo/nominatim-geocoder";
import { PhotonGeocoder } from "./geo/photon-geocoder";
import { EngagementRepository } from "./engagement/engagement-repository";
import { ErrorLogger } from "./logging/error-logger";
import { AUTOMATED_TESTS, TRY_OUT } from "./run-mode";
import { ReminderSender } from "./saved/reminder-sender";
import { EventReviewService } from "./reviews/event-review-service";
import { ReviewRemoval } from "./reviews/review-removal";
import { ReviewRepository } from "./reviews/review-repository";
import { SavedEventRepository } from "./saved/saved-event-repository";
import { EventImportService } from "./import/event-import-service";
import { ImportRunRepository } from "./import/import-run-repository";
import { StoredEventRepository } from "./import/stored-event-repository";
import { DuplicateHider } from "./import/duplicate-hider";
import { IllustrationAssigner } from "./illustrations/illustration-assigner";
import { NominatimAddressFinder, type AddressFinder } from "./geo/address-finder";
import { FixedAddressFinder } from "./geo/fixed-address-finder";
import { CoverageHistoryRepository } from "./sources/coverage-history-repository";
import { CoverageRecorder } from "./sources/coverage-recorder";
import { SourceBenchmark } from "./sources/source-benchmark";
import { SourceFactsRepository } from "./sources/source-facts-repository";
import { SourceReporter } from "./sources/source-report";
import type { TownList } from "./sources/town-coverage";
import { EventSubmissions } from "./submissions/event-submissions";
import { PictureStore } from "./pictures/picture-store";
import { Sitemap } from "./towns/sitemap";
import { TownEvents } from "./towns/town-events";
import { Reviewers } from "./submissions/reviewers";
import { SubmissionCovers } from "./submissions/submission-covers";
import { SubmissionNotifier } from "./submissions/submission-notifier";
import { SubmissionPublisher } from "./submissions/submission-publisher";
import { SubmissionRepository } from "./submissions/submission-repository";
import { SubmissionReview } from "./submissions/submission-review";
import { TravelTimeEstimator } from "./geo/travel-time-estimator";
import { CachedJsonFetcher } from "./http/cached-json-fetcher";
import { FetchJsonFetcher, type JsonFetcher } from "./http/json-fetcher";
import { MemoryCachedJsonFetcher, type MemoryCacheStore } from "./http/memory-cached-json-fetcher";
import { DevMailbox } from "./mail/dev-mailbox";
import type { Mailer } from "./mail/mailer";
import { SmtpMailer } from "./mail/smtp-mailer";
import { enabledSocialProviders, socialProvidersFromEnv, type SocialProvider } from "./auth/social-providers";

const USER_AGENT = "whats-around-me/0.1";
/** The same search is answered from the cache for an hour, unless an import changes the events first. */
const ONE_HOUR = 60 * 60;
/** Places do not move: cache geocoding for a long time, as the free services ask. */
const THIRTY_DAYS = 30 * 24 * 60 * 60;

// State that must outlive a single request lives at module level: it lasts as long as the server instance.
const memoryCache: MemoryCacheStore = new Map();
const geocoderCircuits: CircuitBreakerState = new Map();
const searchResults: SearchResultStore = new Map();
const eventDataVersion: DataVersionState = {};
const errorLogger = new ErrorLogger();

export function createErrorLogger(): ErrorLogger {
  return errorLogger;
}

/** Accounts for this request. The site address comes from the request, so it works locally and online. */
export function createAuthService(env: Env, request: Request): Auth {
  return createAuth({
    database: createDatabase(env.DB),
    secret: requireSecret(env),
    baseURL: new URL(request.url).origin,
    mailer: createMailer(env),
    socialProviders: socialProvidersFromEnv(env),
  });
}

export function createAccountSecurity(env: Env): AccountSecurityRepository {
  return new AccountSecurityRepository(createDatabase(env.DB));
}

export function createAgeCheck(env: Env): AgeCheck {
  return new AgeCheck(createDatabase(env.DB));
}

/** Signed with the same secret as the accounts: changing it only means new links on the next visit. */
export function createCalendarLinks(env: Env): CalendarLinks {
  return new CalendarLinks(requireSecret(env));
}

function requireSecret(env: Env): string {
  if (!env.BETTER_AUTH_SECRET) {
    throw new Error("BETTER_AUTH_SECRET is missing: see 'Avvio in locale' in the README");
  }
  return env.BETTER_AUTH_SECRET;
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
  // Tests, automated or by hand, never send real emails.
  if (AUTOMATED_TESTS || TRY_OUT) return new DevMailbox();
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

export function createEventImportService(env: Env): EventImportService {
  const db = createDatabase(env.DB);
  const events = new StoredEventRepository(db);
  return new EventImportService(events, new ImportRunRepository(db), new DuplicateHider(events), new IllustrationAssigner(events));
}

export function createStoredEvents(env: Env): StoredEventRepository {
  return new StoredEventRepository(createDatabase(env.DB));
}

/** The events people publish themselves, from their side. */
export function createEventSubmissions(env: Env): EventSubmissions {
  return new EventSubmissions(createSubmissionRepository(env), createPictureStore(env), createSubmissionPublisher(env));
}

/** The same events from the reviewer's side. */
export function createSubmissionReview(env: Env, ctx: Pick<ExecutionContext, "waitUntil">): SubmissionReview {
  return new SubmissionReview(createSubmissionRepository(env), createPictureStore(env), createSubmissionPublisher(env), createSubmissionNotifier(env, ctx), createFeaturedEvents(env));
}

/** The image each of those events shows. */
export function createSubmissionCovers(env: Env): SubmissionCovers {
  return new SubmissionCovers(createStoredEvents(env));
}

export function createSubmissionNotifier(env: Env, ctx: Pick<ExecutionContext, "waitUntil">): SubmissionNotifier {
  return new SubmissionNotifier(createMailer(env), siteUrl(env), (work) => ctx.waitUntil(work));
}

export function createSubmissionRepository(env: Env): SubmissionRepository {
  return new SubmissionRepository(createDatabase(env.DB));
}

export function createPictureStore(env: Env): PictureStore {
  return new PictureStore(env.EVENT_PICTURES);
}

export function createReviewers(env: Env): Reviewers {
  // The tests have their own reviewer, whoever the real one is.
  return new Reviewers(AUTOMATED_TESTS || TRY_OUT ? "reviewer@example.com" : env.REVIEWER_EMAILS);
}

function createSubmissionPublisher(env: Env): SubmissionPublisher {
  const db = createDatabase(env.DB);
  const events = new StoredEventRepository(db);
  return new SubmissionPublisher(events, new DuplicateHider(events), new IllustrationAssigner(events), new ImportRunRepository(db), siteUrl(env), () => {
    eventDataVersion.checkedAt = undefined;
  });
}

export function createAddressFinder(): AddressFinder {
  // The automated tests always find the same place, without asking OpenStreetMap at every run.
  if (AUTOMATED_TESTS) return new FixedAddressFinder();
  return new NominatimAddressFinder(cached(new FetchJsonFetcher(USER_AGENT), THIRTY_DAYS));
}

export function createSavedEventRepository(env: Env): SavedEventRepository {
  return new SavedEventRepository(createDatabase(env.DB));
}

export function createReviewRepository(env: Env): ReviewRepository {
  return new ReviewRepository(createDatabase(env.DB));
}

export function createEventReviews(env: Env): EventReviewService {
  return new EventReviewService(createReviewRepository(env), createStoredEvents(env), createSavedEventRepository(env), createSubmissionRepository(env), createPictureStore(env));
}

export function createReviewRemoval(env: Env): ReviewRemoval {
  return new ReviewRemoval(createReviewRepository(env), createPictureStore(env));
}

export function createEngagementRepository(env: Env): EngagementRepository {
  return new EngagementRepository(createDatabase(env.DB));
}

export async function createSourceReporter(env: Env): Promise<SourceReporter> {
  const db = createDatabase(env.DB);
  return new SourceReporter(new SourceFactsRepository(db), new SourceBenchmark(), await loadTowns());
}

export async function createCoverageRecorder(env: Env): Promise<CoverageRecorder> {
  const db = createDatabase(env.DB);
  return new CoverageRecorder(new SourceFactsRepository(db), new CoverageHistoryRepository(db), await loadTowns());
}

/** The list of towns (56 KB) is loaded only when the coverage is worked out: no other page needs it. */
async function loadTowns(): Promise<TownList> {
  return (await import("./sources/towns.json")).default as unknown as TownList;
}

/** For the links in emails and events: locally the dev server, online the published site. */
function siteUrl(env: Env): string {
  return import.meta.env.DEV ? "http://localhost:5173" : env.SITE_URL;
}

export function createReminderSender(env: Env): ReminderSender {
  return new ReminderSender(createSavedEventRepository(env), createMailer(env), siteUrl(env));
}

export function createSubscriptionRepository(env: Env): SubscriptionRepository {
  return new SubscriptionRepository(createDatabase(env.DB));
}

/** Null when no Stripe key is configured: then nobody can subscribe, and the pages say so. */
export async function createBilling(env: Env): Promise<Billing | null> {
  const gateway = await createPaymentGateway(env);
  return gateway && new Billing(gateway, createSubscriptionRepository(env), new PaymentLog(createDatabase(env.DB)));
}

/** Stripe's library (it is large) is loaded only by the few requests that need it. */
async function createPaymentGateway(env: Env): Promise<PaymentGateway | null> {
  // The automated tests never talk to Stripe; who tries the app does, once the key of the Sandbox is there.
  if (AUTOMATED_TESTS || (TRY_OUT && !env.STRIPE_SECRET_KEY)) return new SimulatedGateway();
  if (!env.STRIPE_SECRET_KEY) return null;
  const { StripeGateway } = await import("./billing/stripe-gateway");
  return new StripeGateway(env.STRIPE_SECRET_KEY, env.STRIPE_WEBHOOK_SECRET);
}

const TEST_CODE_HASH = "c51fd0b24b0e48c5db2cf05afebdb7fcc97ae5de5933841e0e0ed1f0f654cfc7";

/** off: nobody can subscribe. test: with the key of a Sandbox no real money moves and real cards are refused. */
export function paymentsMode(env: Env): "off" | "test" | "live" {
  if (AUTOMATED_TESTS || TRY_OUT) return "test";
  if (!env.STRIPE_SECRET_KEY) return "off";
  return /^(sk|rk)_test_/.test(env.STRIPE_SECRET_KEY) ? "test" : "live";
}

export function createPlanRepository(env: Env): PlanRepository {
  return new PlanRepository(createDatabase(env.DB));
}

export function createPromoCodes(env: Env): PromoCodes {
  // Locally there is a code for the tests, "TEST-CODE", that is no use online.
  const hash = AUTOMATED_TESTS || TRY_OUT ? TEST_CODE_HASH : env.PROMO_CODE_HASH;
  return new PromoCodes(createDatabase(env.DB), createPlanRepository(env), hash);
}

export function createLegalAcceptances(env: Env): LegalAcceptances {
  return new LegalAcceptances(createDatabase(env.DB));
}

export function createTrialNoticeSender(env: Env): TrialNoticeSender {
  return new TrialNoticeSender(createSubscriptionRepository(env), createMailer(env), siteUrl(env));
}

export function createFeaturedEvents(env: Env): FeaturedEvents {
  return new FeaturedEvents(createDatabase(env.DB));
}

/** The places the visitor can still search, null when there is no limit; `headers` once the search is done. */
export function createPlaceAllowance(env: Env, request: Request, user: CurrentUser | null, plan: Plan): { allowance: PlaceAllowance | null; headers: () => Headers } {
  const { places } = PLAN_LIMITS[plan];
  if (!Number.isFinite(places)) return { allowance: null, headers: () => new Headers() };
  if (user) return { allowance: new PlaceAllowance(new AccountPlaces(createDatabase(env.DB), user.id), places), headers: () => new Headers() };
  const visitor = new VisitorPlaces(request.headers.get("Cookie"), requireSecret(env));
  return { allowance: new PlaceAllowance(visitor, places), headers: () => new Headers(visitor.setCookie ? { "Set-Cookie": visitor.setCookie } : {}) };
}

/** Reads single events of our database, without a search. */
export function createStoredEventProvider(env: Env): StoredEventProvider {
  return new StoredEventProvider(new StoredEventRepository(createDatabase(env.DB)));
}

export function createFindEventsUseCase(env: Env): FindEventsUseCase {
  return new FindEventsUseCase(createGeocoder(new FetchJsonFetcher(USER_AGENT)), createEventFinder(env), createFeaturedEvents(env));
}

export function createTownEvents(env: Env): TownEvents {
  return new TownEvents(createEventFinder(env), createFeaturedEvents(env));
}

export function createSitemap(env: Env): Sitemap {
  return new Sitemap(createDatabase(env.DB), siteUrl(env));
}

/** The events near a point, from the shared cache. */
export function createEventFinder(env: Env): EventFinder {
  const http = new FetchJsonFetcher(USER_AGENT);
  const search = new EventSearchService(createProviders(env, http), new TravelTimeEstimator());
  const version = new EventDataVersion(new ImportRunRepository(createDatabase(env.DB)), eventDataVersion);
  return new CachedEventFinder(search, ONE_HOUR, searchResults, workersCache(), version);
}

/** The Cloudflare cache of this data centre; missing in unit tests, where everything simply passes through. */
export function workersCache(): Cache | undefined {
  return typeof caches === "undefined" ? undefined : (caches as unknown as { default?: Cache }).default;
}

/** Two cache layers: server memory first, then the Cloudflare cache (works on custom domains), then the network. */
function cached(http: JsonFetcher, ttlSeconds: number): JsonFetcher {
  return new MemoryCachedJsonFetcher(new CachedJsonFetcher(http, ttlSeconds), ttlSeconds, memoryCache);
}

/**
 * Nominatim first, Photon when Nominatim is down. Since 2026-12-13 Photon answers 521 to every request coming from
 * Cloudflare's servers (it works from a PC), so asking it first cost ~100 ms on every new place.
 * Nominatim allows at most 1 request per second: every answer is cached for 30 days.
 */
function createGeocoder(http: JsonFetcher): Geocoder {
  const cachedHttp = cached(http, THIRTY_DAYS);
  return new FallbackGeocoder([
    new CircuitBreakerGeocoder("nominatim", new NominatimGeocoder(cachedHttp), geocoderCircuits),
    new CircuitBreakerGeocoder("photon", new PhotonGeocoder(cachedHttp), geocoderCircuits),
  ]);
}

/**
 * Our database (filled every day by the importers) for every source. Ticketmaster is still asked live, until it gets
 * its own importer (step 9.5 of docs/event-import.md).
 */
function createProviders(env: Env, http: JsonFetcher): EventProvider[] {
  const providers: EventProvider[] = [createStoredEventProvider(env)];
  if (env.TICKETMASTER_API_KEY) {
    const client = new TicketmasterClient(http, env.TICKETMASTER_API_KEY);
    providers.push(new TicketmasterProvider(client, new TicketmasterEventMapper()));
  }
  return providers;
}
