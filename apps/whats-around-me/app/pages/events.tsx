import { useEffect } from "react";
import { useLocation, useNavigation, type ShouldRevalidateFunctionArgs } from "react-router";

import type { Route } from "./+types/events";
import { cloudflareContext } from "../../server/cloudflare-context";
import { EventList } from "../components/events/event-list";
import { SearchingState } from "../components/events/searching-state";
import { LocationSearch } from "../components/search/location-search";
import { useLocale, useMessages } from "../hooks/use-messages";
import { onlyOpensEvent } from "../hooks/use-open-event";
import { formatDayRange } from "../i18n/format";
import { localeFromRequest } from "../i18n/locale-cookie";
import { getCurrentUser } from "../services/auth/current-user";
import { reportedPath } from "../models/error-report";
import { createAuthService, createErrorLogger, createFindEventsUseCase, createSavedEventRepository } from "../services/container";
import { FindEventsUseCase } from "../services/find-events-use-case";
import { readSearchRequest } from "../services/search-request";
import { visitorTimeZone } from "../services/visitor-time-zone";
import { dayIn } from "../models/time-zone";
import { rememberSearch } from "../services/search/last-search";
import { searchResults } from "../services/search/search-result-cache";
import { centredPage } from "../components/ui/centred-page";
import { Notice } from "../components/ui/notice";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "What's around me?" },
    { name: "description", content: "Concerts, fairs, food festivals, exhibitions and celebrations near you." },
  ];
}

/**
 * Runs on the server for every visit to "/". The URL says where and, optionally, when:
 * see readSearchRequest for the accepted forms.
 */
export async function loader({ request, context }: Route.LoaderArgs) {
  const cloudflare = context.get(cloudflareContext);
  const today = dayIn(new Date(), visitorTimeZone(cloudflare, request));
  const search = readSearchRequest(new URL(request.url), await localeFromRequest(request), today);
  const chosenRange = search.datesChosen ? search.range : null;
  if (!search.place) return { status: "idle" as const, query: "", chosenRange };

  const env = cloudflare.env;
  const user = await getCurrentUser(createAuthService(env, request), request);
  // Signed-in people see every event; anonymous visitors see the first ones (limit applied on the server).
  const limit = user ? Number.POSITIVE_INFINITY : FindEventsUseCase.ANONYMOUS_LIMIT;

  const [result, savedIds] = await Promise.all([
    createFindEventsUseCase(env).execute(search.place, search.range, limit),
    user ? createSavedEventRepository(env).savedIds(user.id) : [],
  ]);
  reportDegradedSearch(result, request);
  return { ...result, query: search.query, chosenRange, savedIds };
}

/**
 * In the browser: a search seen in the last minutes comes from memory, so coming back from Map or Saved is instant.
 * Also runs when the page first loads, to keep that first answer (no extra request: it reuses the server's).
 * A search where a source failed is not kept, so coming back tries again.
 */
export async function clientLoader({ request, serverLoader }: Route.ClientLoaderArgs) {
  const search = new URL(request.url).search;
  if (!search) return serverLoader();
  const result = await searchResults.remember(search, serverLoader, isComplete);
  return result as Awaited<ReturnType<typeof serverLoader>>;
}
clientLoader.hydrate = true as const;

function isComplete(result: unknown): boolean {
  const data = result as Awaited<ReturnType<typeof loader>>;
  return data.status === "place-not-found" || (data.status === "found" && !data.incomplete);
}

/** A search that half-worked is not an exception, but we want to know: logged like an error. */
function reportDegradedSearch(
  result: Awaited<ReturnType<FindEventsUseCase["execute"]>>,
  request: Request,
) {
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

/** Saving an event changes only its heart, opening one only the address: no need to run the whole search again. */
export function shouldRevalidate(args: ShouldRevalidateFunctionArgs) {
  return args.formAction === "/saved" || onlyOpensEvent(args) ? false : args.defaultShouldRevalidate;
}

/** What the search bar shows: the typed text, or the place name found from the device position. */
function searchText(data: Route.ComponentProps["loaderData"]): string {
  if (data.query) return data.query;
  return data.status === "found" ? data.location.name : "";
}

/**
 * Idle: the search bar sits in the middle of the screen.
 * Searching: placeholder cards under the bar. With results: the bar moves to the top and the cards appear.
 */
export default function EventsPage({ loaderData: data }: Route.ComponentProps) {
  const t = useMessages();
  const locale = useLocale();
  const navigation = useNavigation();
  const { search } = useLocation();
  useEffect(() => rememberSearch(search), [search]);
  const searching = navigation.state === "loading" && navigation.location.pathname === "/" && navigation.location.search !== "";
  const idle = data.status === "idle";

  return (
    <div className={`grid grid-cols-[minmax(0,1fr)] gap-4 ${idle ? `mx-auto min-h-[62dvh] w-full max-w-2xl content-center md:max-w-3xl md:gap-6 ${centredPage}` : ""}`}>
      <h1 className="sr-only">{t.appName}</h1>
      <LocationSearch defaultValue={searchText(data)} chosenRange={data.chosenRange} alone={idle} />

      {searching ? (
        <SearchingState place={new URLSearchParams(navigation.location.search).get("q") ?? ""} />
      ) : (
        <>
          {idle && <p className="animate-fade-in text-center text-muted md:text-lg">{t.emptyHint}</p>}

          {data.status === "place-not-found" && (
            <Notice tone="warning" role="alert">
              {t.locationNotFound(data.query)}
            </Notice>
          )}

          {data.status === "location-service-unavailable" && (
            <Notice tone="warning" role="alert">
              {t.locationServiceDown}
            </Notice>
          )}

          {data.status === "found" && (
            <EventList
              key={`${data.location.latitude},${data.location.longitude}:${data.chosenRange?.from}:${data.chosenRange?.to}`}
              placeName={data.location.name.split(",")[0] || data.query}
              datesLabel={data.chosenRange ? formatDayRange(data.chosenRange.from, data.chosenRange.to, locale) : null}
              chosenRange={data.chosenRange}
              events={data.visible}
              savedIds={data.savedIds}
              hiddenCount={data.hiddenCount}
              incomplete={data.incomplete}
            />
          )}
        </>
      )}
    </div>
  );
}
