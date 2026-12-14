import { lazy, Suspense, useEffect, useState, type ComponentType } from "react";
import { useLocation, useNavigation } from "react-router";

import type { Route } from "./+types/map";
import { cloudflareContext } from "../../server/cloudflare-context";
import { SignInRequired } from "../components/auth/sign-in-required";
import { LocationSearch } from "../components/search/location-search";
import type { EventMapProps } from "../components/map/event-map";
import { EventGroupSheet } from "../components/map/event-group-sheet";
import { EventSheet } from "../components/map/event-sheet";
import { eventsWithin, type MapDistance } from "../components/map/map-distance";
import { MapDistanceFilter } from "../components/map/map-distance-filter";
import { Spinner } from "../components/spinner";
import { useHydrated } from "../hooks/use-hydrated";
import { useMessages } from "../hooks/use-messages";
import { localeFromRequest } from "../i18n/locale-cookie";
import { getCurrentUser } from "../services/auth/current-user";
import { createAuthService, createFindEventsUseCase, createSavedEventRepository } from "../services/container";
import { readSearchRequest } from "../services/search-request";
import { visitorTimeZone } from "../services/visitor-time-zone";
import { dayIn } from "../models/time-zone";
import { rememberSearch } from "../services/search/last-search";
import type { EventListing } from "../models/event-listing";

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

export default function MapPage({ loaderData: data }: Route.ComponentProps) {
  const t = useMessages();
  const hydrated = useHydrated();
  const navigation = useNavigation();
  const { search } = useLocation();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  // Events sharing one spot, listed in a panel after their group pin is tapped.
  const [group, setGroup] = useState<EventListing[] | null>(null);
  const choose = (id: string | null) => {
    setSelectedId(id);
    setGroup(null);
  };
  // The zone the visitor focuses on. It stays across searches: it is how far they want to go.
  const [distance, setDistance] = useState<MapDistance | null>(null);
  useEffect(() => rememberSearch(search), [search]);
  useEffect(() => choose(null), [search]);

  if (!data.signedIn) return <SignInRequired title={t.gate.mapTitle} body={t.gate.mapBody} />;

  const found = data.status === "found" ? data : null;
  const shown = found ? (distance ? eventsWithin(found.visible, distance) : found.visible) : [];
  const selected = shown.find((event) => event.id === selectedId) ?? null;
  const searching = navigation.state === "loading" && navigation.location.pathname === "/map";
  const placeName = found ? found.location.name : data.query;

  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <h1 className="sr-only">{t.tabs.map}</h1>
      <LocationSearch defaultValue={placeName} chosenRange={data.chosenRange} page="/map" />

      {data.status === "place-not-found" && (
        <p role="alert" className="animate-fade-in rounded-control bg-warning-soft px-3 py-2 text-sm text-warning-ink">
          {t.locationNotFound(data.query)}
        </p>
      )}
      {data.status === "location-service-unavailable" && (
        <p role="alert" className="animate-fade-in rounded-control bg-warning-soft px-3 py-2 text-sm text-warning-ink">
          {t.locationServiceDown}
        </p>
      )}
      {data.status === "idle" && <p className="animate-fade-in text-center text-ink-muted">{t.map.hint}</p>}

      {found && (
        <>
          {found.visible.length > 0 && <MapDistanceFilter value={distance} onChange={setDistance} />}
          <p role="status" className="animate-fade-in text-sm font-semibold text-ink-muted">
            {found.visible.length === 0
              ? t.map.none
              : !distance
                ? t.map.count(found.visible.length)
                : shown.length > 0
                  ? t.map.countWithin(shown.length, distance)
                  : t.map.noneWithin(distance)}
          </p>
          <div className="map-frame relative h-[calc(100dvh-18.5rem)] min-h-80 overflow-hidden rounded-card border border-line-strong bg-surface">
            {hydrated && (
              <Suspense fallback={<MapLoading />}>
                <EventMap center={found.location} events={shown} distance={distance} selectedId={selectedId} onSelect={choose} onOpenGroup={setGroup} />
              </Suspense>
            )}
            {(!hydrated || searching) && <MapLoading />}
            {selected && (
              <EventSheet
                event={selected}
                saved={found.savedIds.includes(selected.id)}
                onClose={() => choose(null)}
              />
            )}
            {!selected && group && <EventGroupSheet events={group} onChoose={choose} onClose={() => choose(null)} />}
          </div>
        </>
      )}
    </div>
  );
}

function MapLoading() {
  return (
    <div className="absolute inset-0 grid place-items-center bg-surface/70">
      <Spinner />
    </div>
  );
}
