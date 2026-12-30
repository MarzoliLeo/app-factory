import { useEffect, useState } from "react";
import { data, useLocation, type ShouldRevalidateFunctionArgs } from "react-router";

import type { Route } from "./+types/events";
import { cloudflareContext } from "../../server/cloudflare-context";
import { EventList } from "../components/events/event-list";
import { PlaceholderCards, SearchingState } from "../components/events/searching-state";
import { NoPlacesLeft } from "../components/plans/no-places-left";
import { LocationSearch } from "../components/search/location-search";
import { SearchHint } from "../components/search/search-hint";
import { SearchProblem } from "../components/search/search-problem";
import { useLocale, useMessages } from "../hooks/use-messages";
import { finishSearchGuide } from "../hooks/use-search-guide";
import { useKept } from "../hooks/use-kept";
import { usePreloadedMap } from "../hooks/use-preloaded-map";
import { usePageLoading } from "../hooks/use-page-loading";
import { onlyOpensEvent } from "../hooks/use-open-event";
import { formatDayRange } from "../i18n/format";
import { rememberSearch } from "../services/search/last-search";
import { rememberedSearch } from "../services/search/remembered-search";
import { answerSearch } from "../services/search/search-answer";
import { centredPage } from "../components/ui/centred-page";

export async function loader({ request, context }: Route.LoaderArgs) {
  const { answer, headers } = await answerSearch(request, context.get(cloudflareContext));
  return data(answer, { headers });
}

export function clientLoader({ request, serverLoader }: Route.ClientLoaderArgs) {
  return rememberedSearch(request, serverLoader);
}
clientLoader.hydrate = true as const;

/** Saving an event changes only its heart, opening one only the address: no need to run the whole search again. */
export function shouldRevalidate(args: ShouldRevalidateFunctionArgs) {
  return args.formAction === "/saved" || args.formAction === "/event-reviews" || onlyOpensEvent(args) ? false : args.defaultShouldRevalidate;
}

/** What the search bar shows: the typed text, or the place name found from the device position. */
function searchText(answer: Route.ComponentProps["loaderData"]): string {
  if (answer.query) return answer.query;
  return answer.status === "found" ? answer.location.name : "";
}

/** Before the first search the address can already have a filter: there is nothing to look for yet. */
function hasPlace(search: string): boolean {
  const params = new URLSearchParams(search);
  return params.has("q") || params.has("lat");
}

/**
 * Idle: the search bar sits in the middle of the screen.
 * Searching: placeholder cards under the bar. With results: the bar moves to the top and the cards appear.
 */
export default function EventsPage({ loaderData: answer }: Route.ComponentProps) {
  const t = useMessages();
  const locale = useLocale();
  const next = usePageLoading();
  const { search } = useLocation();
  // A search beyond the plan's places is not one to come back to: the last one with results stays, under the window.
  const stopped = answer.status === "no-places-left" ? answer : null;
  const lastFound = useKept(answer.status === "found" ? answer : null);
  const found = answer.status === "found" ? answer : stopped && lastFound;
  useEffect(() => {
    if (!stopped) rememberSearch(search);
  }, [search, stopped]);
  useEffect(() => {
    if (answer.status === "found") finishSearchGuide();
  }, [answer.status]);
  const searching = next !== null && next.pathname === "/" && hasPlace(next.search);
  const idle = answer.status === "idle";
  usePreloadedMap(answer.signedIn && found !== null);
  // The list that was already there when the page opened (from another tab, for example) appears at once: the cards rise
  // one after the other only when a search brings new ones.
  const [first] = useState(answer);

  return (
    <div className={`grid grid-cols-[minmax(0,1fr)] gap-4 ${idle ? `mx-auto min-h-[62dvh] w-full max-w-2xl content-center md:max-w-4xl md:gap-6 ${centredPage}` : ""}`}>
      <h1 className="sr-only">{t.appName}</h1>
      <LocationSearch defaultValue={searchText(answer)} chosenRange={answer.chosenRange} alone={idle} />

      {searching ? (
        <SearchingState place={new URLSearchParams(next.search).get("q") ?? ""} />
      ) : (
        <>
          {idle && <SearchHint text={t.emptyHint} />}

          <SearchProblem status={answer.status} query={answer.query} />
          {stopped && !found && <PlaceholderCards />}

          {found && (
            <EventList
              key={`${found.location.latitude},${found.location.longitude}:${found.chosenRange?.from}:${found.chosenRange?.to}:${found.filter.join()}`}
              placeName={found.location.name.split(",")[0] || found.query}
              datesLabel={found.chosenRange ? formatDayRange(found.chosenRange.from, found.chosenRange.to, locale) : null}
              chosenRange={found.chosenRange}
              filtered={found.filter.length > 0}
              events={found.events}
              savedIds={found.savedIds}
              hiddenCount={found.hiddenCount}
              plan={found.plan}
              incomplete={found.incomplete}
              atOnce={found === first || stopped !== null}
            />
          )}
        </>
      )}
      <NoPlacesLeft answer={searching ? null : stopped} behind={lastFound} page="/" />
    </div>
  );
}
