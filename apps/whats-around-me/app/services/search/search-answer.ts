import type { CloudflareRequestContext } from "../../../server/cloudflare-context";
import { localeFromRequest } from "../../i18n/locale-cookie";
import { reportedPath } from "../../models/error-report";
import { closedListing } from "../../models/adults-only";
import { SHARED_EVENT_PARAM } from "../../models/event-address";
import { PLAN_LIMITS } from "../../models/plan";
import { EVENTS_AT_A_TIME, outlineOf, type EventListing } from "../../models/event-listing";
import { dayIn } from "../../models/time-zone";
import { getCurrentUser, type CurrentUser } from "../auth/current-user";
import { createAgeCheck, createAuthService, createErrorLogger, createFindEventsUseCase, createPlaceAllowance, createSavedEventRepository, createSubscriptionRepository } from "../container";
import { TicketmasterEventMapper } from "../events/providers/ticketmaster/ticketmaster-event-mapper";
import type { FindEventsResult } from "../find-events-use-case";
import { readSearchRequest } from "../search-request";
import { visitorTimeZone } from "../visitor-time-zone";

export type SearchAnswer = Awaited<ReturnType<typeof answerSearch>>["answer"];

/**
 * What Events and Map show for the search in the address (readSearchRequest says how it is written): the two pages
 * share this answer, so moving from one to the other needs no second request (remembered-search.ts).
 * How many places and events someone gets depends on their plan (models/plan.ts); the first events travel whole, the
 * others in outline (event-listing.ts). `headers`: the cookie that remembers the places of a visitor without an account.
 */
export async function answerSearch(request: Request, cloudflare: CloudflareRequestContext) {
  const { env } = cloudflare;
  const url = new URL(request.url);
  const today = dayIn(new Date(), visitorTimeZone(cloudflare, request));
  const search = readSearchRequest(url, await localeFromRequest(request), today);
  const chosenRange = search.datesChosen ? search.range : null;
  const user = await getCurrentUser(createAuthService(env, request), request);
  const signedIn = user !== null;
  const plan = user ? await createSubscriptionRepository(env).planOf(user.id) : "anonymous";
  const asked = { signedIn, plan, query: search.query, chosenRange, filter: search.filter };
  if (!search.place) return { answer: { ...asked, status: "idle" as const, query: "" }, headers: new Headers() };

  const { eventsPerSearch: limit } = PLAN_LIMITS[plan];
  const { allowance, headers } = createPlaceAllowance(env, request, user, plan);
  const [result, savedIds] = await Promise.all([
    createFindEventsUseCase(env).execute(search.place, search.range, { filter: search.filter, limit, allowance, sharedId: url.searchParams.get(SHARED_EVENT_PARAM) }),
    user ? createSavedEventRepository(env).savedIds(user.id) : ([] as string[]),
  ]);
  reportDegradedSearch(result, request);
  return { answer: { ...asked, ...inParts(await closeAdultsOnly(result, user, today, env)), savedIds }, headers: headers() };
}

/** Around Zurich there are 2400 events: whole, they would be 5 MB for a phone. */
function inParts(result: FindEventsResult) {
  if (result.status !== "found") return result;
  const { visible, ...rest } = result;
  return { ...rest, events: [...visible.slice(0, EVENTS_AT_A_TIME), ...visible.slice(EVENTS_AT_A_TIME).map((event) => (isStored(event) ? outlineOf(event) : event))] };
}

/** Ticketmaster's events are not in our database, so the rest of them could not be read later. */
function isStored(event: EventListing): boolean {
  return event.source.provider !== TicketmasterEventMapper.PROVIDER;
}

/**
 * Takes the details off the events for adults, for whoever may not see them. After the search, whose answer is kept for
 * all visitors alike: here it becomes this visitor's own.
 */
async function closeAdultsOnly(result: FindEventsResult, user: CurrentUser | null, today: string, env: Env): Promise<FindEventsResult> {
  if (result.status !== "found" || !result.visible.some((event) => event.adultsOnly)) return result;
  const gate = await createAgeCheck(env).gateOf(user, today);
  if (!gate) return result;
  return { ...result, visible: result.visible.map((event) => (event.adultsOnly ? closedListing(event, gate) : event)) };
}

/** A search that half-worked is not an exception, but we want to know: logged like an error. */
function reportDegradedSearch(result: FindEventsResult, request: Request): void {
  const message =
    result.status === "location-service-unavailable"
      ? "No geocoding service answered"
      : result.status === "found" && result.failedProviders.length > 0
        ? `Event sources failed: ${result.failedProviders.join(", ")}`
        : null;
  if (!message) return;
  const report = { source: "server" as const, kind: "search-degraded", message, path: reportedPath(new URL(request.url)) };
  createErrorLogger().report({ ...report, userAgent: request.headers.get("user-agent") });
}
