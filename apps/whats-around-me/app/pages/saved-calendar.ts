import type { Route } from "./+types/saved-calendar";
import { cloudflareContext } from "../../server/cloudflare-context";
import { calendarEntry } from "../models/calendar-entry";
import { requireUser } from "../services/auth/current-user";
import { icsFile } from "../services/calendar/ics-file";
import { createAuthService, createSavedEventRepository } from "../services/container";

/**
 * The calendar file of one saved event (/saved/<event id>/calendar.ics). Only its owner gets it:
 * anonymous visitors are sent to sign in, and an event someone else saved is simply not found.
 */
export async function loader({ request, params, context }: Route.LoaderArgs) {
  const env = context.get(cloudflareContext).env;
  const user = await requireUser(createAuthService(env, request), request);
  const saved = await createSavedEventRepository(env).find(user.id, params.eventId);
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
