import { redirect } from "react-router";

import type { Route } from "./+types/new-event";
import { cloudflareContext } from "../../server/cloudflare-context";
import { SubmissionForm } from "../components/organiser/submission-form";
import { useMessages } from "../hooks/use-messages";
import { localeFromRequest } from "../i18n/locale-cookie";
import { PLAN_LIMITS } from "../models/plan";
import { dayIn } from "../models/time-zone";
import { requireUser, requireUserOrRefuse } from "../services/auth/current-user";
import { createAuthService, createEventSubmissions, createFeaturedEvents, createReviewers, createSubmissionNotifier, createSubmissionRepository, createSubscriptionRepository } from "../services/container";
import { problemOf, readDraft } from "../services/submissions/submission-request";
import { visitorTimeZone } from "../services/visitor-time-zone";

export async function loader({ request, context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext);
  const user = await requireUser(createAuthService(env, request), request);
  const plan = await createSubscriptionRepository(env).planOf(user.id);
  const [[last], featuredLeft] = await Promise.all([createEventSubmissions(env).list(user.id), createFeaturedEvents(env).left(user.id, plan)]);
  // Before 2026-12-22 the contact could be a phone number: then the account's email is suggested instead.
  const contact = last?.details.contact.includes("@") ? last.details.contact : user.email;
  return { known: { organiserName: last?.details.organiserName ?? "", contact, phone: last?.details.phone ?? "" }, plan, featuredLeft };
}

export async function action({ request, context }: Route.ActionArgs) {
  const cloudflare = context.get(cloudflareContext);
  const user = await requireUserOrRefuse(createAuthService(cloudflare.env, request), request);
  const today = dayIn(new Date(), visitorTimeZone(cloudflare, request));
  const draft = await readDraft(request, today, await localeFromRequest(request));
  if ("errors" in draft) return draft;
  const plan = await createSubscriptionRepository(cloudflare.env).planOf(user.id);
  const submissions = createEventSubmissions(cloudflare.env);
  const id = crypto.randomUUID();
  const result = await submissions.send(user.id, draft, PLAN_LIMITS[plan].eventsPerMonth, id);
  const featured = result === "sent" && draft.feature && (await createFeaturedEvents(cloudflare.env).feature(user.id, plan, id, today, submissions)) === "waiting";
  if (result === "sent") {
    const { env, ctx } = cloudflare;
    createSubmissionNotifier(env, ctx).arrived(draft.details.title, createReviewers(env).emails, createSubmissionRepository(env), new Date());
  }
  return (result === "notFound" ? null : problemOf(result)) ?? redirect(featured ? "/my-events?sent=1&featured=1" : "/my-events?sent=1");
}

export default function NewEventPage({ loaderData, actionData }: Route.ComponentProps) {
  const t = useMessages().organiser;
  return <SubmissionForm title={t.newTitle} submission={null} known={loaderData.known} featuring={{ plan: loaderData.plan, left: loaderData.featuredLeft }} problem={actionData} />;
}
