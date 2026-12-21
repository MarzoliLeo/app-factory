import type { Route } from "./+types/find-address";
import { cloudflareContext } from "../../server/cloudflare-context";
import { localeFromRequest } from "../i18n/locale-cookie";
import { requireUserOrRefuse } from "../services/auth/current-user";
import { createAddressFinder, createAuthService } from "../services/container";
import type { AddressMatch } from "../services/geo/address-finder";

type FoundPlaces = { status: "found"; places: AddressMatch[] } | { status: "unavailable" };

/** GET /find-address?q=…: the places with that name or address, for the form that publishes an event. */
export async function loader({ request, context }: Route.LoaderArgs): Promise<FoundPlaces> {
  await requireUserOrRefuse(createAuthService(context.get(cloudflareContext).env, request), request);
  const text = (new URL(request.url).searchParams.get("q") ?? "").trim().slice(0, 300);
  if (text === "") return { status: "found", places: [] };
  try {
    return { status: "found", places: await createAddressFinder().find(text, await localeFromRequest(request)) };
  } catch (error) {
    console.error("Address search failed", error);
    return { status: "unavailable" };
  }
}
