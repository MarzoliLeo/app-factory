import { lazy, Suspense, useEffect, useState, type ComponentType } from "react";
import { Link, useLocation, useNavigate, type ShouldRevalidateFunctionArgs } from "react-router";

import type { Route } from "./+types/map";
import { cloudflareContext } from "../../server/cloudflare-context";
import { SignInRequired } from "../components/auth/sign-in-required";
import { centredPage } from "../components/ui/centred-page";
import { LocationSearch } from "../components/search/location-search";
import { NoPlacesLeft } from "../components/plans/no-places-left";
import { SearchHint } from "../components/search/search-hint";
import { SearchProblem } from "../components/search/search-problem";
import type { EventMapProps } from "../components/map/event-map";
import { EventGroupSheet } from "../components/map/event-group-sheet";
import { EventSheet } from "../components/map/event-sheet";
import { eventsWithin, type MapDistance } from "../components/map/map-distance";
import { MapDistanceFilter } from "../components/map/map-distance-filter";
import { Spinner } from "@heroui/react";
import { EventDetails } from "../components/events/event-details/event-details";
import { onlyOpensEvent, useOpenEvent } from "../hooks/use-open-event";
import { finishSearchGuide } from "../hooks/use-search-guide";
import { useKept } from "../hooks/use-kept";
import { useHydrated } from "../hooks/use-hydrated";
import { useMessages } from "../hooks/use-messages";
import { usePageLoading } from "../hooks/use-page-loading";
import { rememberSearch } from "../services/search/last-search";
import { rememberedSearch } from "../services/search/remembered-search";
import { answerSearch, type SearchAnswer } from "../services/search/search-answer";
import { isWhole, type EventOutline } from "../models/event-listing";
import { useWholeEvents } from "../hooks/use-event-contents";
import { eventContents } from "../services/search/event-contents";
import { eventHash } from "../models/event-address";
import { useWideScreen } from "../hooks/use-wide-screen";

// MapLibre (~310 KB compressed) is downloaded only when someone opens the map, and only by the browser:
// on the server the map is never drawn, so the build leaves it out of the Worker (import.meta.env.SSR is fixed at build).
const EventMap = lazy<ComponentType<EventMapProps>>(() =>
  import.meta.env.SSR
    ? Promise.resolve({ default: () => null })
    : import("../components/map/event-map").then((module) => ({ default: module.EventMap })),
);

/**
 * For signed-in people only (checked here, on the server). Same address and same search as the Events page
 * (/map?q=Cesena&from=…), so the two tabs always show the same place and dates; on the map every event is shown.
 */
export async function loader({ request, context }: Route.LoaderArgs) {
  const { answer } = await answerSearch(request, context.get(cloudflareContext));
  return forSignedIn(answer);
}

/** The Events page may have the same search already: then no request at all. */
export async function clientLoader({ request, serverLoader }: Route.ClientLoaderArgs) {
  return forSignedIn(await rememberedSearch(request, serverLoader));
}
clientLoader.hydrate = true as const;

function forSignedIn(answer: SearchAnswer | { signedIn: false }) {
  return answer.signedIn && "status" in answer ? { ...answer, signedIn: true as const } : { signedIn: false as const };
}

/** Opening an event over the map changes only the address: no need to run the search again. */
export function shouldRevalidate(args: ShouldRevalidateFunctionArgs) {
  return onlyOpensEvent(args) ? false : args.defaultShouldRevalidate;
}

export default function MapPage({ loaderData: data }: Route.ComponentProps) {
  const t = useMessages();
  const hydrated = useHydrated();
  const next = usePageLoading();
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const wide = useWideScreen();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // Beyond the plan's places the last map stays, under the window that says so.
  const stopped = data.signedIn && data.status === "no-places-left" ? data : null;
  const lastFound = useKept(data.signedIn && data.status === "found" ? data : null);
  const found = data.signedIn && data.status === "found" ? data : stopped && lastFound;
  // Events sharing one spot, listed in a panel after their group pin is tapped, until it is closed.
  const [group, setGroup] = useState<EventOutline[] | null>(null);
  const choose = (id: string | null) => {
    setGroup(null);
    show(id);
  };
  /** From the list of a group, which stays: closing the event goes back to it. */
  const show = (id: string | null) => {
    setSelectedId(id);
    // On a computer a pin opens the whole event at once; on a phone first the short panel (EventSheet), which has
    // nothing to say about an event closed to this visitor.
    const closed = found?.events.some((event) => event.id === id && event.ageGate);
    if (id && (wide || closed)) navigate({ pathname, search, hash: eventHash(id) }, { state: { openedHere: true }, preventScrollReset: true });
  };
  // The zone the visitor focuses on. It stays across searches: it is how far they want to go.
  const [distance, setDistance] = useState<MapDistance | null>(null);
  useEffect(() => {
    if (!stopped) rememberSearch(search);
  }, [search, stopped]);
  useEffect(() => {
    if (found) finishSearchGuide();
  }, [found !== null]);
  useEffect(() => choose(null), [search]);
  /** An event chosen earlier would keep the list hidden. */
  const openGroup = (events: EventOutline[]) => {
    setSelectedId(null);
    setGroup(events);
  };
  useEffect(() => setGroup(null), [distance]);
  const { openEvent, closeEvent } = useOpenEvent(found?.events ?? []);

  const shown = found ? (distance ? eventsWithin(found.events, distance) : found.events) : [];
  // The panels open with everything in them: usually it is here already (keepReady).
  const chosen = shown.find((event) => event.id === selectedId);
  const [selected = null] = useWholeEvents(chosen ? [chosen] : []) ?? [];
  const sheet = selected && !wide && !selected.ageGate ? selected : null;

  if (!data.signedIn) return <SignInRequired title={t.gate.mapTitle} body={t.gate.mapBody} />;

  const searching = next?.pathname === "/map";
  const placeName = data.query || (found?.location.name ?? "");

  const limitWindow = <NoPlacesLeft answer={searching ? null : stopped} behind={lastFound} page="/map" />;

  if (!found) {
    return (
      <div className={`mx-auto grid w-full max-w-2xl grid-cols-[minmax(0,1fr)] gap-4 md:max-w-4xl md:gap-6 ${centredPage}`}>
        <h1 className="sr-only">{t.tabs.map}</h1>
        <LocationSearch defaultValue={placeName} chosenRange={data.chosenRange} page="/map" alone />
        {!searching && <SearchProblem status={data.status} query={data.query} />}
        {limitWindow}
        {data.status === "idle" && <SearchHint text={t.map.hint} />}
      </div>
    );
  }

  return (
    // The map fills the screen between the header (a phone has none here: see AppShell) and the tabs.
    <div className="map-page fixed inset-x-0 top-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] md:top-19 md:bottom-0">
      <h1 className="sr-only">{t.tabs.map}</h1>
      {limitWindow}
      <div className="map-frame absolute inset-0 overflow-hidden bg-default">
        {hydrated && (
          <Suspense fallback={<MapLoading />}>
            <EventMap center={found.location} events={shown} distance={distance} selectedId={selectedId} onSelect={choose} onOpenGroup={openGroup} onInSight={keepReady} />
          </Suspense>
        )}
        {(!hydrated || searching) && <MapLoading />}
        {group && <EventGroupSheet key={group.map((event) => event.id).join()} events={group} covered={sheet !== null} onChoose={show} onClose={() => choose(null)} />}
        {sheet && <EventSheet event={sheet} saved={found.savedIds.includes(sheet.id)} onClose={() => show(null)} />}
      </div>

      {/* Laid over the map; the empty space between its parts lets taps through. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 grid grid-cols-[minmax(0,1fr)] gap-3 px-4 pt-[max(1rem,env(safe-area-inset-top))] *:pointer-events-auto md:max-w-md">
        <LocationSearch defaultValue={placeName} chosenRange={data.chosenRange} page="/map" onMap />
        {found.events.length > 0 && <MapDistanceFilter value={distance} onChange={setDistance} />}
        {found.hiddenCount > 0 && (
          <Link to="/plans" className="gold-frame gold-button animate-fade-in inline-flex min-h-11 items-center justify-self-start rounded-full px-4 text-sm font-bold">
            {t.plans.moreOnMap(found.hiddenCount)}
          </Link>
        )}
        <p role="status" className="animate-fade-in justify-self-start rounded-full bg-overlay px-3 py-1 text-sm font-semibold shadow-md">
          {found.events.length === 0
            ? found.filter.length > 0
              ? t.filter.none
              : t.map.none
            : !distance
              ? t.map.count(found.events.length)
              : shown.length > 0
                ? t.map.countWithin(shown.length, distance)
                : t.map.noneWithin(distance)}
        </p>
      </div>

      <EventDetails event={openEvent} saved={openEvent !== null && found.savedIds.includes(openEvent.id)} onClose={closeEvent} />
    </div>
  );
}

/** How many events in sight are read in advance: more than fit on a screen, unless many share one spot. */
const READ_AHEAD = 120;

/** Reads what the visitor may tap next, so it opens at once. */
function keepReady(inSight: EventOutline[]): void {
  eventContents.want(inSight.slice(0, READ_AHEAD).filter((event) => !isWhole(event)).map((event) => event.id));
}

function MapLoading() {
  return (
    <div className="absolute inset-0 grid place-items-center bg-background/70">
      <Spinner color="current" />
    </div>
  );
}
