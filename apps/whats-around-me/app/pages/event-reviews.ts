import { data, type ShouldRevalidateFunctionArgs } from "react-router";

import type { Route } from "./+types/event-reviews";
import { cloudflareContext, type CloudflareRequestContext } from "../../server/cloudflare-context";
import { MAX_REVIEW_PHOTOS, type EventReviews, type ReviewField, type ReviewRefusal } from "../models/event-review";
import { dayIn } from "../models/time-zone";
import { getCurrentUser, requireUserOrRefuse, type CurrentUser } from "../services/auth/current-user";
import { createAgeCheck, createAuthService, createEventReviews, createReviewRemoval, createReviewRepository } from "../services/container";
import { isTooHeavy } from "../services/pictures/chosen-pictures";
import { parseReview } from "../services/reviews/review-input";
import { visitorTimeZone } from "../services/visitor-time-zone";

/** GET /event-reviews?event=…: asked for when an event opens. Anyone can read them. */
export async function loader({ request, context }: Route.LoaderArgs): Promise<EventReviews> {
  const cloudflare = context.get(cloudflareContext);
  const user = await getCurrentUser(createAuthService(cloudflare.env, request), request);
  const { service, event, today } = await reviewable(cloudflare, request, user, new URL(request.url).searchParams.get("event"));
  return service.of(event, user, today);
}

export type ReviewAnswer = { done: true } | { done: false; errors?: ReviewField[]; refusal?: ReviewRefusal };

/** Write (or write again), delete one's own, report someone else's. */
export async function action({ request, context }: Route.ActionArgs) {
  const cloudflare = context.get(cloudflareContext);
  const user = await requireUserOrRefuse(createAuthService(cloudflare.env, request), request);
  if (isTooHeavy(request, MAX_REVIEW_PHOTOS)) return data<ReviewAnswer>({ done: false, errors: ["photos"] }, { status: 413 });
  const form = await request.formData();
  const id = String(form.get("id") ?? "");

  switch (form.get("intent")) {
    case "write": {
      const { service, event, today } = await reviewable(cloudflare, request, user, form.get("event"));
      const parsed = await parseReview(form);
      if (!parsed.ok) return data<ReviewAnswer>({ done: false, errors: parsed.errors }, { status: 400 });
      const refusal = await service.write(event, user.id, parsed.review, today);
      return refusal ? data<ReviewAnswer>({ done: false, refusal }, { status: 409 }) : data<ReviewAnswer>({ done: true });
    }
    case "delete":
      await createReviewRemoval(cloudflare.env).byAuthor(user.id, id);
      return data<ReviewAnswer>({ done: true });
    case "report":
      await createReviewRepository(cloudflare.env).report(id, new Date());
      return data<ReviewAnswer>({ done: true });
    default:
      throw data(null, { status: 400 });
  }
}

/** Only what is done to the reviews changes them. */
export function shouldRevalidate({ formAction }: ShouldRevalidateFunctionArgs) {
  return formAction === "/event-reviews";
}

/** The event asked for. One for adults does not exist for those who may not see it. */
async function reviewable(cloudflare: CloudflareRequestContext, request: Request, user: CurrentUser | null, eventId: unknown) {
  const service = createEventReviews(cloudflare.env);
  const today = dayIn(new Date(), visitorTimeZone(cloudflare, request));
  const event = typeof eventId === "string" ? await service.find(eventId, user?.id ?? null) : null;
  if (!event || (event.adultsOnly && (await createAgeCheck(cloudflare.env).gateOf(user, today)))) throw data(null, { status: 404 });
  return { service, event, today };
}
