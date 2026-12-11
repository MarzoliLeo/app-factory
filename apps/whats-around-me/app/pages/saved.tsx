import { data } from "react-router";

import type { Route } from "./+types/saved";
import { cloudflareContext } from "../../server/cloudflare-context";
import { SignInRequired } from "../components/auth/sign-in-required";
import { SavedList } from "../components/saved/saved-list";
import { useMessages } from "../hooks/use-messages";
import { localeFromRequest } from "../i18n/locale-cookie";
import { dayOf } from "../models/day-range";
import { getCurrentUser, requireUserOrRefuse } from "../services/auth/current-user";
import { createAuthService, createSavedEventRepository } from "../services/container";
import { nextSendDay, reminderDay } from "../models/reminder-day";
import { parseSaveRequest } from "../services/saved/saved-event-input";

/** Signed-in people get their saved events; anonymous visitors get nothing but the explanation. */
export async function loader({ request, context }: Route.LoaderArgs) {
  const env = context.get(cloudflareContext).env;
  const user = await getCurrentUser(createAuthService(env, request), request);
  if (!user) return { signedIn: false as const };
  const now = new Date();
  return {
    signedIn: true as const,
    saved: await createSavedEventRepository(env).list(user.id),
    today: dayOf(now),
    firstSendDay: nextSendDay(now),
  };
}

/** Save, remove, reminder on / off. Every request is checked against the session on the server. */
export async function action({ request, context }: Route.ActionArgs) {
  const env = context.get(cloudflareContext).env;
  const user = await requireUserOrRefuse(createAuthService(env, request), request);
  const saved = createSavedEventRepository(env);
  const form = await request.formData();
  const eventId = String(form.get("eventId") ?? "");

  switch (form.get("intent")) {
    case "save": {
      const input = parseSaveRequest(form);
      if (!input) return data({ error: "invalidEvent" }, { status: 400 });
      await saved.save(user.id, input.event, input.day);
      return { saved: true };
    }
    case "remove":
      await saved.remove(user.id, eventId);
      return { saved: false };
    case "remind": {
      const item = await saved.find(user.id, eventId);
      if (!item) return data({ error: "notFound" }, { status: 404 });
      const sendOn = reminderDay(item.day, nextSendDay(new Date()));
      if (!sendOn) return data({ error: "tooLate" }, { status: 400 });
      await saved.setReminder(user.id, eventId, sendOn, await localeFromRequest(request));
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
  return <SavedList saved={loaderData.saved} today={loaderData.today} firstSendDay={loaderData.firstSendDay} />;
}
