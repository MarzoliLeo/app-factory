import { data, redirect } from "react-router";

import type { Route } from "./+types/edit-event";
import { cloudflareContext } from "../../server/cloudflare-context";
import { SubmissionForm } from "../components/organiser/submission-form";
import { useMessages } from "../hooks/use-messages";
import { localeFromRequest } from "../i18n/locale-cookie";
import { dayIn } from "../models/time-zone";
import { requireUser, requireUserOrRefuse } from "../services/auth/current-user";
import { createAuthService, createEventSubmissions, createReviewers, createSubmissionNotifier, createSubmissionRepository } from "../services/container";
import { sendEvent } from "../services/submissions/send-event";
import { problemOf, readDraft } from "../services/submissions/submission-request";
import { visitorTimeZone } from "../services/visitor-time-zone";

/** Only the author finds it: for anyone else the event does not exist. */
export async function loader({ request, params, context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext);
  const user = await requireUser(createAuthService(env, request), request);
  const submission = await createEventSubmissions(env).find(user.id, params.id);
  if (!submission) throw data(null, { status: 404 });
  return { submission };
}

export async function action({ request, params, context }: Route.ActionArgs) {
  const cloudflare = context.get(cloudflareContext);
  const user = await requireUserOrRefuse(createAuthService(cloudflare.env, request), request);
  const draft = await readDraft(request, dayIn(new Date(), visitorTimeZone(cloudflare, request)), await localeFromRequest(request));
  if ("errors" in draft) return draft;
  const result = await createEventSubmissions(cloudflare.env).change(user.id, params.id, draft);
  if (result === "sent") {
    const { env, ctx } = cloudflare;
    createSubmissionNotifier(env, ctx).arrived(draft.details.title, createReviewers(env).emails, createSubmissionRepository(env), new Date());
  }
  if (result === "notFound") throw data(null, { status: 404 });
  return problemOf(result) ?? redirect("/my-events?sent=1");
}

export function clientAction({ serverAction }: Route.ClientActionArgs) {
  return sendEvent(serverAction);
}

export default function EditEventPage({ loaderData: { submission }, actionData }: Route.ComponentProps) {
  const t = useMessages().organiser;
  return <SubmissionForm title={t.editTitle} submission={submission} known={{ ...submission.details, phone: submission.details.phone ?? "" }} problem={actionData} />;
}
