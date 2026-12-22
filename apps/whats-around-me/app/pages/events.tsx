import { useEffect, useState } from "react";
import { useLocation, type ShouldRevalidateFunctionArgs } from "react-router";

import type { Route } from "./+types/events";
import { cloudflareContext } from "../../server/cloudflare-context";
import { EventList } from "../components/events/event-list";
import { SearchingState } from "../components/events/searching-state";
import { LocationSearch } from "../components/search/location-search";
import { SearchProblem } from "../components/search/search-problem";
import { useLocale, useMessages } from "../hooks/use-messages";
import { usePreloadedMap } from "../hooks/use-preloaded-map";
import { usePageLoading } from "../hooks/use-page-loading";
import { onlyOpensEvent } from "../hooks/use-open-event";
import { formatDayRange } from "../i18n/format";
import { rememberSearch } from "../services/search/last-search";
import { rememberedSearch } from "../services/search/remembered-search";
import { answerSearch } from "../services/search/search-answer";
import { centredPage } from "../components/ui/centred-page";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "What's around me?" },
    { name: "description", content: "Concerts, fairs, food festivals, exhibitions and celebrations near you." },
  ];
}

export function loader({ request, context }: Route.LoaderArgs) {
  return answerSearch(request, context.get(cloudflareContext));
}

export function clientLoader({ request, serverLoader }: Route.ClientLoaderArgs) {
  return rememberedSearch(request, serverLoader);
}
clientLoader.hydrate = true as const;

/** Saving an event changes only its heart, opening one only the address: no need to run the whole search again. */
export function shouldRevalidate(args: ShouldRevalidateFunctionArgs) {
  return args.formAction === "/saved" || onlyOpensEvent(args) ? false : args.defaultShouldRevalidate;
}

/** What the search bar shows: the typed text, or the place name found from the device position. */
function searchText(data: Route.ComponentProps["loaderData"]): string {
  if (data.query) return data.query;
  return data.status === "found" ? data.location.name : "";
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
export default function EventsPage({ loaderData: data }: Route.ComponentProps) {
  const t = useMessages();
  const locale = useLocale();
  const next = usePageLoading();
  const { search } = useLocation();
  useEffect(() => rememberSearch(search), [search]);
  const searching = next !== null && next.pathname === "/" && hasPlace(next.search);
  const idle = data.status === "idle";
  usePreloadedMap(data.signedIn && data.status === "found");
  // The list that was already there when the page opened (from another tab, for example) appears at once: the cards rise
  // one after the other only when a search brings new ones.
  const [first] = useState(data);

  return (
    <div className={`grid grid-cols-[minmax(0,1fr)] gap-4 ${idle ? `mx-auto min-h-[62dvh] w-full max-w-2xl content-center md:max-w-4xl md:gap-6 ${centredPage}` : ""}`}>
      <h1 className="sr-only">{t.appName}</h1>
      <LocationSearch defaultValue={searchText(data)} chosenRange={data.chosenRange} alone={idle} />

      {searching ? (
        <SearchingState place={new URLSearchParams(next.search).get("q") ?? ""} />
      ) : (
        <>
          {idle && <p className="animate-fade-in text-center text-muted md:text-lg">{t.emptyHint}</p>}

          <SearchProblem status={data.status} query={data.query} />

          {data.status === "found" && (
            <EventList
              key={`${data.location.latitude},${data.location.longitude}:${data.chosenRange?.from}:${data.chosenRange?.to}:${data.filter.join()}`}
              placeName={data.location.name.split(",")[0] || data.query}
              datesLabel={data.chosenRange ? formatDayRange(data.chosenRange.from, data.chosenRange.to, locale) : null}
              chosenRange={data.chosenRange}
              filtered={data.filter.length > 0}
              events={data.events}
              savedIds={data.savedIds}
              hiddenCount={data.hiddenCount}
              incomplete={data.incomplete}
              atOnce={data === first}
            />
          )}
        </>
      )}
    </div>
  );
}
