import { lazy, Suspense, useEffect, useState, type ComponentType } from "react";
import { useLocation, useNavigate, type ShouldRevalidateFunctionArgs } from "react-router";

import type { Route } from "./+types/map";
import { cloudflareContext } from "../../server/cloudflare-context";
import { SignInRequired } from "../components/auth/sign-in-required";
import { centredPage } from "../components/ui/centred-page";
import { LocationSearch } from "../components/search/location-search";
import { SearchProblem } from "../components/search/search-problem";
import type { EventMapProps } from "../components/map/event-map";
import { EventGroupSheet } from "../components/map/event-group-sheet";
import { EventSheet } from "../components/map/event-sheet";
import { eventsWithin, type MapDistance } from "../components/map/map-distance";
import { MapDistanceFilter } from "../components/map/map-distance-filter";
import { Spinner } from "@heroui/react";
import { EventDetails } from "../components/events/event-details/event-details";
import { onlyOpensEvent, useOpenEvent } from "../hooks/use-open-event";
import { useHydrated } from "../hooks/use-hydrated";
import { useMessages } from "../hooks/use-messages";
import { usePageLoading } from "../hooks/use-page-loading";
import { localeFromRequest } from "../i18n/locale-cookie";
import { getCurrentUser } from "../services/auth/current-user";
import { createAuthService, createFindEventsUseCase, createSavedEventRepository } from "../services/container";
import { readSearchRequest } from "../services/search-request";
import { visitorTimeZone } from "../services/visitor-time-zone";
import { dayIn } from "../models/time-zone";
import { rememberSearch } from "../services/search/last-search";
import type { EventListing } from "../models/event-listing";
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
  const cloudflare = context.get(cloudflareContext);
  const env = cloudflare.env;
  const user = await getCurrentUser(createAuthService(env, request), request);
  if (!user) return { signedIn: false as const };

  const today = dayIn(new Date(), visitorTimeZone(cloudflare, request));
  const search = readSearchRequest(new URL(request.url), await localeFromRequest(request), today);
  const chosenRange = search.datesChosen ? search.range : null;
  if (!search.place) return { signedIn: true as const, status: "idle" as const, query: "", chosenRange };

  const [result, savedIds] = await Promise.all([
    createFindEventsUseCase(env).execute(search.place, search.range, Number.POSITIVE_INFINITY),
    createSavedEventRepository(env).savedIds(user.id),
  ]);
  return { signedIn: true as const, ...result, query: search.query, chosenRange, savedIds };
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
  // Events sharing one spot, listed in a panel after their group pin is tapped.
  const [group, setGroup] = useState<EventListing[] | null>(null);
  const choose = (id: string | null) => {
    setSelectedId(id);
    setGroup(null);
    // On a computer a pin opens the whole event at once; on a phone first the short panel (EventSheet).
    if (id && wide) navigate({ pathname, search, hash: eventHash(id) }, { state: { openedHere: true }, preventScrollReset: true });
  };
  // The zone the visitor focuses on. It stays across searches: it is how far they want to go.
  const [distance, setDistance] = useState<MapDistance | null>(null);
  useEffect(() => rememberSearch(search), [search]);
  useEffect(() => choose(null), [search]);
  const found = data.signedIn && data.status === "found" ? data : null;
  const { openEvent, closeEvent } = useOpenEvent(found?.visible ?? []);

  if (!data.signedIn) return <SignInRequired title={t.gate.mapTitle} body={t.gate.mapBody} />;

  const shown = found ? (distance ? eventsWithin(found.visible, distance) : found.visible) : [];
  const selected = shown.find((event) => event.id === selectedId) ?? null;
  const searching = next?.pathname === "/map";
  const placeName = data.query || (found?.location.name ?? "");

  if (!found) {
    return (
      <div className={`mx-auto grid w-full max-w-2xl grid-cols-[minmax(0,1fr)] gap-4 md:max-w-4xl md:gap-6 ${centredPage}`}>
        <h1 className="sr-only">{t.tabs.map}</h1>
        <LocationSearch defaultValue={placeName} chosenRange={data.chosenRange} page="/map" alone />
        {!searching && <SearchProblem status={data.status} query={data.query} />}
        {data.status === "idle" && <p className="animate-fade-in text-center text-muted md:text-lg">{t.map.hint}</p>}
      </div>
    );
  }

  return (
    // The map fills the screen between the header (a phone has none here: see AppShell) and the tabs.
    <div className="map-page fixed inset-x-0 top-0 bottom-[calc(4rem+env(safe-area-inset-bottom))] md:top-19 md:bottom-0">
      <h1 className="sr-only">{t.tabs.map}</h1>
      <div className="map-frame absolute inset-0 overflow-hidden bg-default">
        {hydrated && (
          <Suspense fallback={<MapLoading />}>
            <EventMap center={found.location} events={shown} distance={distance} selectedId={selectedId} onSelect={choose} onOpenGroup={setGroup} />
          </Suspense>
        )}
        {(!hydrated || searching) && <MapLoading />}
        {selected && !wide && <EventSheet event={selected} saved={found.savedIds.includes(selected.id)} onClose={() => choose(null)} />}
        {!selected && group && <EventGroupSheet events={group} onChoose={choose} onClose={() => choose(null)} />}
      </div>

      {/* Laid over the map; the empty space between its parts lets taps through. */}
      <div className="pointer-events-none absolute inset-x-0 top-0 grid grid-cols-[minmax(0,1fr)] gap-3 px-4 pt-[max(1rem,env(safe-area-inset-top))] *:pointer-events-auto md:max-w-md">
        <LocationSearch defaultValue={placeName} chosenRange={data.chosenRange} page="/map" onMap />
        {found.visible.length > 0 && <MapDistanceFilter value={distance} onChange={setDistance} />}
        <p role="status" className="animate-fade-in justify-self-start rounded-full bg-overlay px-3 py-1 text-sm font-semibold shadow-md">
          {found.visible.length === 0
            ? t.map.none
            : !distance
              ? t.map.count(found.visible.length)
              : shown.length > 0
                ? t.map.countWithin(shown.length, distance)
                : t.map.noneWithin(distance)}
        </p>
      </div>

      <EventDetails event={openEvent} saved={openEvent !== null && found.savedIds.includes(openEvent.id)} onClose={closeEvent} />
    </div>
  );
}

function MapLoading() {
  return (
    <div className="absolute inset-0 grid place-items-center bg-background/70">
      <Spinner color="current" />
    </div>
  );
}
