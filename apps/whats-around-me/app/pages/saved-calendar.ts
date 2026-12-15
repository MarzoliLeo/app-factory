import type { Route } from "./+types/saved-calendar";
import { cloudflareContext } from "../../server/cloudflare-context";
import { calendarEntry } from "../models/calendar-entry";
import { icsFile } from "../services/calendar/ics-file";
import { createCalendarLinks, createSavedEventRepository } from "../services/container";

/**
 * The calendar file of one saved event. The signed link is what gives access, not the session: the phone may open
 * it where the person is not signed in (see CalendarLinks). Any other link is simply not found.
 */
export async function loader({ request, params, context }: Route.LoaderArgs) {
  const env = context.get(cloudflareContext).env;
  const userId = await createCalendarLinks(env).owner(params.eventId, new URL(request.url).searchParams);
  const saved = userId && (await createSavedEventRepository(env).find(userId, params.eventId));
  if (!saved) throw new Response("Not found", { status: 404 });

  return new Response(icsFile(calendarEntry(saved)), {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      // inline: iPhone opens it in Calendar ("Add to Calendar"); computers download it.
      "Content-Disposition": 'inline; filename="event.ics"',
      "Cache-Control": "private, no-store",
    },
  });
}
