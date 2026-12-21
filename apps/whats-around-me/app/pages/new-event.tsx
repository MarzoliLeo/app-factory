import { redirect } from "react-router";

import type { Route } from "./+types/new-event";
import { cloudflareContext } from "../../server/cloudflare-context";
import { SubmissionForm } from "../components/organiser/submission-form";
import { useMessages } from "../hooks/use-messages";
import { localeFromRequest } from "../i18n/locale-cookie";
import { dayIn } from "../models/time-zone";
import { requireUser, requireUserOrRefuse } from "../services/auth/current-user";
import { createAuthService, createEventSubmissions } from "../services/container";
import { problemOf, readDraft } from "../services/submissions/submission-request";
import { visitorTimeZone } from "../services/visitor-time-zone";

export async function loader({ request, context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext);
  const user = await requireUser(createAuthService(env, request), request);
  const [last] = await createEventSubmissions(env).list(user.id);
  return { known: { organiserName: last?.details.organiserName ?? "", contact: last?.details.contact ?? user.email } };
}

export async function action({ request, context }: Route.ActionArgs) {
  const cloudflare = context.get(cloudflareContext);
  const user = await requireUserOrRefuse(createAuthService(cloudflare.env, request), request);
  const draft = await readDraft(request, dayIn(new Date(), visitorTimeZone(cloudflare, request)), await localeFromRequest(request));
  if ("errors" in draft) return draft;
  const result = await createEventSubmissions(cloudflare.env).send(user.id, draft);
  return (result === "notFound" ? null : problemOf(result)) ?? redirect("/my-events?sent=1");
}

export default function NewEventPage({ loaderData, actionData }: Route.ComponentProps) {
  const t = useMessages().organiser;
  return <SubmissionForm title={t.newTitle} submission={null} known={loaderData.known} problem={actionData} />;
}
