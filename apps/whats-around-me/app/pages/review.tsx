import { data } from "react-router";

import type { Route } from "./+types/review";
import { cloudflareContext, type CloudflareRequestContext } from "../../server/cloudflare-context";
import { ReviewCard } from "../components/organiser/review-card";
import { Notice } from "../components/ui/notice";
import { useMessages } from "../hooks/use-messages";
import { requireUser, requireUserOrRefuse, type CurrentUser } from "../services/auth/current-user";
import { createAuthService, createReviewers, createSubmissionReview } from "../services/container";

/**
 * The reviewer's page, reached only by its address (it is also in the reviewer's email): nothing in the app links to
 * it. For any other account it does not exist (404), and neither do its actions.
 */
function requireReviewer({ env }: CloudflareRequestContext, user: CurrentUser): void {
  if (!createReviewers(env).includes(user)) throw data(null, { status: 404 });
}

export async function loader({ request, context }: Route.LoaderArgs) {
  const cloudflare = context.get(cloudflareContext);
  // Signed out, for example from the link in the email: sign in first, then back here.
  requireReviewer(cloudflare, await requireUser(createAuthService(cloudflare.env, request), request));
  const review = createSubmissionReview(cloudflare.env, cloudflare.ctx);
  const [waiting, online] = await Promise.all([review.waiting(), review.online()]);
  return { waiting, online };
}

type Outcome = { id: string; outcome: "approved" | "done" | "changed" | "reasonMissing" };

export async function action({ request, context }: Route.ActionArgs): Promise<Outcome> {
  const cloudflare = context.get(cloudflareContext);
  requireReviewer(cloudflare, await requireUserOrRefuse(createAuthService(cloudflare.env, request), request));
  const review = createSubmissionReview(cloudflare.env, cloudflare.ctx);
  const form = await request.formData();
  const id = String(form.get("id") ?? "");
  const seenAt = new Date(Number(form.get("seenAt")));
  const intent = form.get("intent");

  if (intent === "approve") return { id, outcome: (await review.approve(id, seenAt)) === "done" ? "approved" : "changed" };
  if (intent !== "reject" && intent !== "takeOffline") throw data(null, { status: 400 });
  const reason = String(form.get("reason") ?? "").trim().slice(0, 1000);
  if (reason === "") return { id, outcome: "reasonMissing" };
  return { id, outcome: intent === "reject" ? await review.reject(id, seenAt, reason) : await review.takeOffline(id, reason) };
}

export default function ReviewPage({ loaderData: { waiting, online }, actionData }: Route.ComponentProps) {
  const t = useMessages().organiser.review;
  const missing = actionData?.outcome === "reasonMissing" ? actionData.id : null;
  return (
    <section className="animate-fade-in mx-auto grid w-full max-w-3xl gap-4">
      <h1 className="text-2xl font-extrabold tracking-tight">{t.title}</h1>
      {actionData && actionData.outcome !== "reasonMissing" && (
        <Notice role="status" tone={actionData.outcome === "changed" ? "warning" : "info"}>
          {t[actionData.outcome]}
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
