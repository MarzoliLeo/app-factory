import { data } from "react-router";

import type { Route } from "./+types/review";
import { cloudflareContext } from "../../server/cloudflare-context";
import { ReviewCard } from "../components/organiser/review-card";
import { ReportedReview } from "../components/reviews/reported-review";
import { Notice } from "../components/ui/notice";
import { useMessages } from "../hooks/use-messages";
import { requireReviewer, requireReviewerOrRefuse } from "../services/auth/require-reviewer";
import { createReviewRemoval, createReviewRepository, createSubmissionReview } from "../services/container";

/** The reviewer's page: from the account menu, which shows it only to reviewers, or from their email. */
export async function loader({ request, context }: Route.LoaderArgs) {
  const cloudflare = context.get(cloudflareContext);
  await requireReviewer(cloudflare, request);
  const review = createSubmissionReview(cloudflare.env, cloudflare.ctx);
  const [waiting, online, reported] = await Promise.all([review.waiting(), review.online(), createReviewRepository(cloudflare.env).reported()]);
  return { waiting, online, reported };
}

type Outcome = { id: string; outcome: "approved" | "done" | "changed" | "reasonMissing" | "reviewDone" };

export async function action({ request, context }: Route.ActionArgs): Promise<Outcome> {
  const cloudflare = context.get(cloudflareContext);
  await requireReviewerOrRefuse(cloudflare, request);
  const review = createSubmissionReview(cloudflare.env, cloudflare.ctx);
  const form = await request.formData();
  const id = String(form.get("id") ?? "");
  const seenAt = new Date(Number(form.get("seenAt")));
  const intent = form.get("intent");

  if (intent === "keepReview" || intent === "removeReview") {
    await (intent === "keepReview" ? createReviewRepository(cloudflare.env).keep(id) : createReviewRemoval(cloudflare.env).byReviewer(id));
    return { id, outcome: "reviewDone" };
  }
  if (intent === "approve") return { id, outcome: (await review.approve(id, seenAt, form.get("adultsOnly") === "on")) === "done" ? "approved" : "changed" };
  if (intent !== "reject" && intent !== "takeOffline") throw data(null, { status: 400 });
  const reason = String(form.get("reason") ?? "").trim().slice(0, 1000);
  if (reason === "") return { id, outcome: "reasonMissing" };
  return { id, outcome: intent === "reject" ? await review.reject(id, seenAt, reason) : await review.takeOffline(id, reason) };
}

export default function ReviewPage({ loaderData: { waiting, online, reported }, actionData }: Route.ComponentProps) {
  const messages = useMessages();
  const t = messages.organiser.review;
  const missing = actionData?.outcome === "reasonMissing" ? actionData.id : null;
  return (
    <section className="animate-fade-in mx-auto grid w-full max-w-3xl gap-4">
      <h1 className="text-2xl font-extrabold tracking-tight">{t.title}</h1>
      {actionData && actionData.outcome !== "reasonMissing" && (
        <Notice role="status" tone={actionData.outcome === "changed" ? "warning" : "done"}>
          {actionData.outcome === "reviewDone" ? messages.reviews.check.done : t[actionData.outcome]}
        </Notice>
      )}
      {waiting.length === 0 ? (
        <p className="py-4 text-muted">{t.empty}</p>
      ) : (
        <div className="divide-y divide-separator">
          {/* A new version is a new card: nothing typed for the old one stays. */}
          {waiting.map((submission) => (
            <ReviewCard key={`${submission.id}:${submission.submittedAt.getTime()}`} submission={submission} list="waiting" reasonMissing={missing === submission.id} />
          ))}
        </div>
      )}
      {reported.length > 0 && (
        <>
          <h2 className="mt-6 text-xl font-extrabold tracking-tight">{messages.reviews.check.title(reported.length)}</h2>
          <div className="divide-y divide-separator">
            {reported.map((review) => (
              <ReportedReview key={review.id} review={review} />
            ))}
          </div>
        </>
      )}
      {online.length > 0 && (
        <>
          <h2 className="mt-6 text-xl font-extrabold tracking-tight">{t.onlineTitle(online.length)}</h2>
          <div className="divide-y divide-separator">
            {online.map((submission) => (
              <ReviewCard key={submission.id} submission={submission} list="online" reasonMissing={missing === submission.id} />
            ))}
          </div>
        </>
      )}
    </section>
  );
}
