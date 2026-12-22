import type { Route } from "./+types/event-contents";
import { cloudflareContext } from "../../server/cloudflare-context";
import { localeFromRequest } from "../i18n/locale-cookie";
import { closedContent } from "../models/adults-only";
import { contentOf, EVENTS_AT_A_TIME, type EventContent } from "../models/event-listing";
import { dayIn } from "../models/time-zone";
import { requireUserOrRefuse } from "../services/auth/current-user";
import { createAgeCheck, createAuthService, createStoredEventProvider } from "../services/container";
import { visitorTimeZone } from "../services/visitor-time-zone";

/**
 * GET /event-contents?id=…&id=…: the texts and the other details of some events of a search, by id. For signed-in people:
 * the others only have the first events, sent whole with the page.
 */
export async function loader({ request, context }: Route.LoaderArgs): Promise<Record<string, EventContent>> {
  const cloudflare = context.get(cloudflareContext);
  const user = await requireUserOrRefuse(createAuthService(cloudflare.env, request), request);
  const ids = new URL(request.url).searchParams.getAll("id").slice(0, EVENTS_AT_A_TIME);
  const events = await createStoredEventProvider(cloudflare.env).byIds(ids, await localeFromRequest(request));
  const gate = events.some((event) => event.adultsOnly) ? await createAgeCheck(cloudflare.env).gateOf(user, dayIn(new Date(), visitorTimeZone(cloudflare, request))) : null;
  return Object.fromEntries(events.map((event) => [event.id, event.adultsOnly && gate ? closedContent(event) : contentOf(event)]));
}
