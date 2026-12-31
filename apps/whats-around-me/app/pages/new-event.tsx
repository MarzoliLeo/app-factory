import { useEffect } from "react";
import { redirect, useLocation, useNavigate } from "react-router";

import type { Route } from "./+types/new-event";
import { cloudflareContext } from "../../server/cloudflare-context";
import { SubmissionForm } from "../components/organiser/submission-form";
import { useEventDraft } from "../hooks/use-event-draft";
import { useMessages } from "../hooks/use-messages";
import { localeFromRequest } from "../i18n/locale-cookie";
import { PLAN_LIMITS } from "../models/plan";
import { dayIn } from "../models/time-zone";
import { requireUser, requireUserOrRefuse } from "../services/auth/current-user";
import { createAuthService, createEventSubmissions, createFeaturedEvents, createReviewers, createSubmissionNotifier, createSubmissionRepository, createPlanRepository } from "../services/container";
import { draftStore } from "../services/submissions/draft-store";
import { problemOf, readDraft } from "../services/submissions/submission-request";
import { visitorTimeZone } from "../services/visitor-time-zone";

export async function loader({ request, context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext);
  const user = await requireUser(createAuthService(env, request), request);
  const plan = await createPlanRepository(env).of(user.id);
  const [[last], featuredLeft] = await Promise.all([createEventSubmissions(env).list(user.id), createFeaturedEvents(env).left(user.id, plan)]);
  // Before 2026-12-22 the contact could be a phone number: then the account's email is suggested instead.
  const contact = last?.details.contact.includes("@") ? last.details.contact : user.email;
  return { owner: user.id, known: { organiserName: last?.details.organiserName ?? "", contact, phone: last?.details.phone ?? "" }, plan, featuredLeft };
}

export async function action({ request, context }: Route.ActionArgs) {
  const cloudflare = context.get(cloudflareContext);
  const user = await requireUserOrRefuse(createAuthService(cloudflare.env, request), request);
  const today = dayIn(new Date(), visitorTimeZone(cloudflare, request));
  const draft = await readDraft(request, today, await localeFromRequest(request));
  if ("errors" in draft) return draft;
  const plan = await createPlanRepository(cloudflare.env).of(user.id);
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

/** Once it is sent, the answer is a redirect: the draft has done its job. */
export async function clientAction({ serverAction }: Route.ClientActionArgs) {
  try {
    return await serverAction();
  } catch (answer) {
    if (answer instanceof Response) await draftStore.clear().catch(() => {});
    throw answer;
  }
}

export default function NewEventPage({ loaderData: { owner, known, plan, featuredLeft }, actionData }: Route.ComponentProps) {
  const t = useMessages().organiser;
  const { draft, discard } = useEventDraft(owner);
  const { pathname, hash } = useLocation();
  const navigate = useNavigate();
  // Without a draft every question is still to answer: from the first.
  useEffect(() => {
    if (draft === null && hash) void navigate({ pathname }, { replace: true });
  }, [draft]);
  return (
    <SubmissionForm
      // The fields take the draft when they are made.
      key={draft?.savedAt ?? "new"}
      title={t.newTitle}
      submission={null}
      draft={draft ?? null}
      draftOwner={owner}
      onDiscard={discard}
      known={known}
      featuring={{ plan, left: featuredLeft }}
      problem={actionData}
    />
  );
}
