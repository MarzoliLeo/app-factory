import type { Route } from "./+types/events";
import { EventList } from "../components/event-list";
import { LocationSearch } from "../components/location-search";
import { useMessages } from "../hooks/use-messages";
import { localeFromRequest } from "../i18n/messages";
import { cloudflareContext } from "../../server/cloudflare-context";
import { createFindEventsUseCase } from "../services/container";
import type { PlaceRequest } from "../services/find-events-use-case";

export function meta({}: Route.MetaArgs) {
  return [
    { title: "What's around me?" },
    { name: "description", content: "Concerti, fiere, sagre, mostre e feste vicino a te." },
  ];
}

/**
 * Runs on the server for every visit to "/".
 * URL in: "/" (nothing yet), "/?q=Cesena" (typed place) or "/?lat=44.1&lon=12.2" (device position).
 */
export async function loader({ request, context }: Route.LoaderArgs) {
  const url = new URL(request.url);
  const placeRequest = readPlaceRequest(url, localeFromRequest(request));
  if (!placeRequest) return { status: "idle" as const };

  const query = url.searchParams.get("q") ?? "";
  const result = await createFindEventsUseCase(context.get(cloudflareContext).env).execute(placeRequest);
  return { ...result, query };
}

function readPlaceRequest(url: URL, language: "it" | "en"): PlaceRequest | null {
  const latitude = Number(url.searchParams.get("lat"));
  const longitude = Number(url.searchParams.get("lon"));
  if (url.searchParams.has("lat") && Number.isFinite(latitude) && Number.isFinite(longitude)) {
    return { kind: "coordinates", latitude, longitude };
  }
  const text = url.searchParams.get("q")?.trim();
  return text ? { kind: "text", text, language } : null;
}

/** Idle: the search bar sits in the middle of the screen. With a place: it moves to the top and the cards appear. */
export default function EventsPage({ loaderData: data }: Route.ComponentProps) {
  const t = useMessages();
  const idle = data.status === "idle";

  return (
    <div className={`grid grid-cols-[minmax(0,1fr)] gap-4 ${idle ? "min-h-[62dvh] content-center" : ""}`}>
      {idle && <h1 className="animate-fade-in text-center text-2xl font-extrabold text-balance">{t.searchLabel}</h1>}

      <LocationSearch defaultValue={idle ? "" : data.query || (data.status === "found" ? data.location.name : "")} />

      {idle && <p className="animate-fade-in text-center text-ink-muted">{t.emptyHint}</p>}

      {data.status === "place-not-found" && (
        <p role="alert" className="animate-fade-in rounded-control bg-warning-soft px-3 py-2 text-sm text-warning-ink">
          {t.locationNotFound(data.query)}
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
