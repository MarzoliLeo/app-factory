import type { Route } from "./+types/events";
import { EventList } from "../components/event-list";
import { LocationSearch } from "../components/location-search";
import { useMessages } from "../hooks/use-messages";
import { localeFromRequest } from "../i18n/locale-cookie";
import type { Locale } from "../i18n/messages";
import { cloudflareContext } from "../../server/cloudflare-context";
import { getCurrentUser } from "../services/auth/current-user";
import { createAuthService, createFindEventsUseCase } from "../services/container";
import { FindEventsUseCase, type PlaceRequest } from "../services/find-events-use-case";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "What's around me?" },
    { name: "description", content: "Concerts, fairs, food festivals, exhibitions and celebrations near you." },
  ];
}

/**
 * Runs on the server for every visit to "/".
 * URL in: "/" (nothing yet), "/?q=Cesena" (typed place) or "/?lat=44.1&lon=12.2" (device position).
 */
export async function loader({ request, context }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const placeRequest = readPlaceRequest(url, await localeFromRequest(request));
  if (!placeRequest) return { status: "idle" as const };

  const env = context.get(cloudflareContext).env;
  const user = await getCurrentUser(createAuthService(env, request), request);
  // Signed-in people see every event; anonymous visitors see the first ones (limit applied on the server).
  const limit = user ? Number.POSITIVE_INFINITY : FindEventsUseCase.ANONYMOUS_LIMIT;

  const query = url.searchParams.get("q") ?? "";
  const result = await createFindEventsUseCase(env).execute(placeRequest, limit);
  return { ...result, query };
}

function readPlaceRequest(url: URL, language: Locale): PlaceRequest | null {
  const latitude = Number(url.searchParams.get("lat"));
  const longitude = Number(url.searchParams.get("lon"));
  if (url.searchParams.has("lat") && Number.isFinite(latitude) && Number.isFinite(longitude)) {
    return { kind: "coordinates", latitude, longitude, language };
  }
  const text = url.searchParams.get("q")?.trim();
  return text ? { kind: "text", text, language } : null;
}

/** What the search bar shows: the typed text, or the place name found from the device position. */
function searchText(data: Route.ComponentProps["loaderData"]): string {
  if (data.status === "idle") return "";
  if (data.query) return data.query;
  return data.status === "found" ? data.location.name : "";
}

/** Idle: the search bar sits in the middle of the screen. With a place: it moves to the top and the cards appear. */
export default function EventsPage({ loaderData: data }: Route.ComponentProps) {
  const t = useMessages();
  const idle = data.status === "idle";

  return (
    <div className={`grid grid-cols-[minmax(0,1fr)] gap-4 ${idle ? "min-h-[62dvh] content-center" : ""}`}>
      <h1 className="sr-only">{t.appName}</h1>
      <LocationSearch defaultValue={searchText(data)} />

      {idle && <p className="animate-fade-in text-center text-ink-muted">{t.emptyHint}</p>}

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

      {data.status === "found" && (
        <EventList
          placeName={data.location.name.split(",")[0] || data.query}
          events={data.visible}
          hiddenCount={data.hiddenCount}
          incomplete={data.incomplete}
        />
      )}
    </div>
  );
}
