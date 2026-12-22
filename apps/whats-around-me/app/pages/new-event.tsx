import { redirect } from "react-router";

import type { Route } from "./+types/new-event";
import { cloudflareContext } from "../../server/cloudflare-context";
import { SubmissionForm } from "../components/organiser/submission-form";
import { useMessages } from "../hooks/use-messages";
import { localeFromRequest } from "../i18n/locale-cookie";
import { dayIn } from "../models/time-zone";
import { requireUser, requireUserOrRefuse } from "../services/auth/current-user";
import { createAuthService, createEventSubmissions, createReviewers, createSubmissionNotifier, createSubmissionRepository } from "../services/container";
import { problemOf, readDraft } from "../services/submissions/submission-request";
import { visitorTimeZone } from "../services/visitor-time-zone";

export async function loader({ request, context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext);
  const user = await requireUser(createAuthService(env, request), request);
  const [last] = await createEventSubmissions(env).list(user.id);
  // Before 2026-12-22 the contact could be a phone number: then the account's email is suggested instead.
  const contact = last?.details.contact.includes("@") ? last.details.contact : user.email;
  return { known: { organiserName: last?.details.organiserName ?? "", contact, phone: last?.details.phone ?? "" } };
}

export async function action({ request, context }: Route.ActionArgs) {
  const cloudflare = context.get(cloudflareContext);
  const user = await requireUserOrRefuse(createAuthService(cloudflare.env, request), request);
  const draft = await readDraft(request, dayIn(new Date(), visitorTimeZone(cloudflare, request)), await localeFromRequest(request));
  if ("errors" in draft) return draft;
  const result = await createEventSubmissions(cloudflare.env).send(user.id, draft);
  if (result === "sent") {
    const { env, ctx } = cloudflare;
    createSubmissionNotifier(env, ctx).arrived(draft.details.title, createReviewers(env).emails, createSubmissionRepository(env), new Date());
  }
  return (result === "notFound" ? null : problemOf(result)) ?? redirect("/my-events?sent=1");
}

export default function NewEventPage({ loaderData, actionData }: Route.ComponentProps) {
  const t = useMessages().organiser;
  return <SubmissionForm title={t.newTitle} submission={null} known={loaderData.known} problem={actionData} />;
}
