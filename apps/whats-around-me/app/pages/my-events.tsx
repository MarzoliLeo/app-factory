import { data, redirect, useSearchParams } from "react-router";

import type { Route } from "./+types/my-events";
import { cloudflareContext } from "../../server/cloudflare-context";
import { SignInRequired } from "../components/auth/sign-in-required";
import { MyEventCard } from "../components/organiser/my-event-card";
import { ButtonLink } from "../components/ui/button-link";
import { Notice } from "../components/ui/notice";
import { useMessages } from "../hooks/use-messages";
import { getCurrentUser, requireUserOrRefuse } from "../services/auth/current-user";
import { createAuthService, createEventSubmissions, createReviewers } from "../services/container";

/** The events someone publishes, with where each one stands. */
export async function loader({ request, context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext);
  const user = await getCurrentUser(createAuthService(env, request), request);
  if (!user) return { signedIn: false as const };
  return { signedIn: true as const, submissions: await createEventSubmissions(env).list(user.id), reviewer: createReviewers(env).includes(user) };
}

/** Delete one. */
export async function action({ request, context }: Route.ActionArgs) {
  const { env } = context.get(cloudflareContext);
  const user = await requireUserOrRefuse(createAuthService(env, request), request);
  const id = (await request.formData()).get("id");
  if (typeof id !== "string") throw data(null, { status: 400 });
  await createEventSubmissions(env).remove(user.id, id);
  return redirect("/my-events?deleted=1");
}

export default function MyEventsPage({ loaderData }: Route.ComponentProps) {
  const t = useMessages().organiser;
  const [searchParams] = useSearchParams();
  if (!loaderData.signedIn) return <SignInRequired title={t.gateTitle} body={t.gateBody} />;
  const { submissions, reviewer } = loaderData;
  const notice = searchParams.has("sent") ? t.sentNotice : searchParams.has("deleted") ? t.deletedNotice : null;
  return (
    <section className="animate-fade-in mx-auto grid w-full max-w-2xl gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-extrabold tracking-tight">{t.listTitle}</h1>
        <div className="flex gap-2">
          {reviewer && (
            <ButtonLink to="/review" variant="secondary">
              {t.review.title}
            </ButtonLink>
          )}
          <ButtonLink to="/my-events/new" viewTransition>
            {t.add}
          </ButtonLink>
        </div>
      </div>
      {notice && <Notice role="status">{notice}</Notice>}
      {submissions.length === 0 ? (
        <p className="py-6 text-muted">{t.listEmpty}</p>
      ) : (
        <div className="divide-y divide-separator">
          {submissions.map((submission) => (
            <MyEventCard key={submission.id} submission={submission} />
          ))}
        </div>
      )}
    </section>
  );
}
