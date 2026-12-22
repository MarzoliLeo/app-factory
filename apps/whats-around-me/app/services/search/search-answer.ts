import type { CloudflareRequestContext } from "../../../server/cloudflare-context";
import { localeFromRequest } from "../../i18n/locale-cookie";
import { reportedPath } from "../../models/error-report";
import { SHARED_EVENT_PARAM } from "../../models/event-address";
import { dayIn } from "../../models/time-zone";
import { getCurrentUser } from "../auth/current-user";
import { createAuthService, createErrorLogger, createFindEventsUseCase, createSavedEventRepository } from "../container";
import { FindEventsUseCase, type FindEventsResult } from "../find-events-use-case";
import { readSearchRequest } from "../search-request";
import { visitorTimeZone } from "../visitor-time-zone";

export type SearchAnswer = Awaited<ReturnType<typeof answerSearch>>;

/**
 * What Events and Map show for the search in the address (readSearchRequest says how it is written): the two pages
 * share this answer, so moving from one to the other needs no second request (remembered-search.ts).
 * Signed-in people get every event; anonymous visitors the first ones, with the limit applied here, on the server.
 */
export async function answerSearch(request: Request, cloudflare: CloudflareRequestContext) {
  const { env } = cloudflare;
  const url = new URL(request.url);
  const today = dayIn(new Date(), visitorTimeZone(cloudflare, request));
  const search = readSearchRequest(url, await localeFromRequest(request), today);
  const chosenRange = search.datesChosen ? search.range : null;
  const user = await getCurrentUser(createAuthService(env, request), request);
  const signedIn = user !== null;
  if (!search.place) return { status: "idle" as const, signedIn, query: "", chosenRange };

  const limit = user ? Number.POSITIVE_INFINITY : FindEventsUseCase.ANONYMOUS_LIMIT;
  const [result, savedIds] = await Promise.all([
    createFindEventsUseCase(env).execute(search.place, search.range, limit, url.searchParams.get(SHARED_EVENT_PARAM)),
    user ? createSavedEventRepository(env).savedIds(user.id) : ([] as string[]),
  ]);
  reportDegradedSearch(result, request);
  return { ...result, signedIn, query: search.query, chosenRange, savedIds };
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
