import { data } from "react-router";

import type { Route } from "./+types/saved";
import { cloudflareContext } from "../../server/cloudflare-context";
import { SignInRequired } from "../components/auth/sign-in-required";
import { SavedList } from "../components/saved/saved-list";
import { useMessages } from "../hooks/use-messages";
import { localeFromRequest } from "../i18n/locale-cookie";
import { getCurrentUser, requireUserOrRefuse } from "../services/auth/current-user";
import { createAuthService, createCalendarLinks, createEventReviews, createSavedEventRepository } from "../services/container";
import { signatureOf } from "../models/event-review";
import { isStillToCome, localHour, readReminderTime, reminderMoment } from "../models/reminder-time";
import { pageData, TEN_MINUTES } from "../services/page-data-cache";
import { parseSaveRequest } from "../services/saved/saved-event-input";
import { visitorTimeZone } from "../services/visitor-time-zone";

/** Signed-in people get their saved events; anonymous visitors get nothing but the explanation. */
export async function loader({ request, context }: Route.LoaderArgs) {
  const cloudflare = context.get(cloudflareContext);
  const user = await getCurrentUser(createAuthService(cloudflare.env, request), request);
  if (!user) return { signedIn: false as const };
  const timeZone = visitorTimeZone(cloudflare, request);
  const links = createCalendarLinks(cloudflare.env);
  const [saved, reviews] = await Promise.all([createSavedEventRepository(cloudflare.env).list(user.id), createEventReviews(cloudflare.env).writtenBy(user.id)]);
  return {
    signedIn: true as const,
    saved: await Promise.all(saved.map(async (item) => ({ ...item, calendarUrl: await links.create(user.id, item.event.id), review: reviews.get(item.event.id) ?? null }))),
    signature: signatureOf(user.email),
    now: localHour(new Date(), timeZone),
  };
}

export function clientLoader({ serverLoader }: Route.ClientLoaderArgs) {
  return pageData.remember("/saved", serverLoader, { maxAgeMs: TEN_MINUTES });
}
clientLoader.hydrate = true as const;

/** Save, remove, reminder on (or moved) / off. Every request is checked against the session on the server. */
export async function action({ request, context }: Route.ActionArgs) {
  const cloudflare = context.get(cloudflareContext);
  const env = cloudflare.env;
  const user = await requireUserOrRefuse(createAuthService(env, request), request);
  const saved = createSavedEventRepository(env);
  const form = await request.formData();
  const eventId = String(form.get("eventId") ?? "");

  switch (form.get("intent")) {
    case "save": {
      const input = parseSaveRequest(form);
      if (!input) return data({ error: "invalidEvent" }, { status: 400 });
      await saved.save(user.id, input.event, input.day, await createEventReviews(env).subjectOf(input.event.id));
      return { saved: true };
    }
    case "remove":
      await saved.remove(user.id, eventId);
      return { saved: false };
    case "remind": {
      const item = await saved.find(user.id, eventId);
      if (!item) return data({ error: "notFound" }, { status: 404 });
      const time = readReminderTime(form);
      if (!time) return data({ error: "invalidTime" }, { status: 400 });
      // The reminder keeps the zone it was turned on in: the chosen hour is the one there.
      const timeZone = visitorTimeZone(cloudflare, request);
      if (!isStillToCome(item.day, time, localHour(new Date(), timeZone))) return data({ error: "tooLate" }, { status: 400 });
      const locale = await localeFromRequest(request);
      await saved.setReminder(user.id, eventId, { sendAt: reminderMoment(item.day, time, timeZone), timeZone, locale });
      return { ok: true };
    }
    case "forget":
      await saved.removeReminder(user.id, eventId);
      return { ok: true };
    default:
      return data({ error: "unknownIntent" }, { status: 400 });
  }
}

export default function SavedPage({ loaderData }: Route.ComponentProps) {
  const t = useMessages();
  if (!loaderData.signedIn) return <SignInRequired title={t.gate.savedTitle} body={t.gate.savedBody} />;
  return <SavedList saved={loaderData.saved} now={loaderData.now} signature={loaderData.signature} />;
}
