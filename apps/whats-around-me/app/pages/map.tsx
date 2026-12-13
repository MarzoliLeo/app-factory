import { lazy, Suspense, useEffect, useState, type ComponentType } from "react";
import { useLocation, useNavigation } from "react-router";

import type { Route } from "./+types/map";
import { cloudflareContext } from "../../server/cloudflare-context";
import { SignInRequired } from "../components/auth/sign-in-required";
import { LocationSearch } from "../components/search/location-search";
import type { EventMapProps } from "../components/map/event-map";
import { EventSheet } from "../components/map/event-sheet";
import { Spinner } from "../components/spinner";
import { useHydrated } from "../hooks/use-hydrated";
import { useMessages } from "../hooks/use-messages";
import { localeFromRequest } from "../i18n/locale-cookie";
import { getCurrentUser } from "../services/auth/current-user";
import { createAuthService, createFindEventsUseCase, createSavedEventRepository } from "../services/container";
import { readSearchRequest } from "../services/search-request";
import { rememberSearch } from "../services/search/last-search";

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
  const env = context.get(cloudflareContext).env;
  const user = await getCurrentUser(createAuthService(env, request), request);
  if (!user) return { signedIn: false as const };

  const search = readSearchRequest(new URL(request.url), await localeFromRequest(request));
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
  useEffect(() => rememberSearch(search), [search]);
  useEffect(() => setSelectedId(null), [search]);

  if (!data.signedIn) return <SignInRequired title={t.gate.mapTitle} body={t.gate.mapBody} />;

  const found = data.status === "found" ? data : null;
  const selected = found?.visible.find((event) => event.id === selectedId) ?? null;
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
          <p role="status" className="animate-fade-in text-sm font-semibold text-ink-muted">
            {found.visible.length > 0 ? t.map.count(found.visible.length) : t.map.none}
          </p>
          <div className="map-frame relative h-[calc(100dvh-17rem)] min-h-80 overflow-hidden rounded-card border border-line-strong bg-surface">
            {hydrated && (
              <Suspense fallback={<MapLoading />}>
                <EventMap center={found.location} events={found.visible} selectedId={selectedId} onSelect={setSelectedId} />
              </Suspense>
            )}
            {(!hydrated || searching) && <MapLoading />}
            {selected && (
              <EventSheet
                event={selected}
                saved={found.savedIds.includes(selected.id)}
                onClose={() => setSelectedId(null)}
              />
            )}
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
