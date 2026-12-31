import { Card } from "@heroui/react";
import { data, redirect, useSearchParams } from "react-router";

import type { Route } from "./+types/my-events";
import { cloudflareContext } from "../../server/cloudflare-context";
import { SignInRequired } from "../components/auth/sign-in-required";
import { ImageIcon, PlusIcon } from "../components/icons";
import { DraftCard } from "../components/organiser/draft-card";
import { MyEventCard } from "../components/organiser/my-event-card";
import { ButtonLink } from "../components/ui/button-link";
import { Notice } from "../components/ui/notice";
import { useMessages } from "../hooks/use-messages";
import { PLAN_LIMITS } from "../models/plan";
import { dayIn } from "../models/time-zone";
import { getCurrentUser, requireUserOrRefuse } from "../services/auth/current-user";
import { createAuthService, createEventSubmissions, createFeaturedEvents, createPlanRepository, createSubmissionCovers } from "../services/container";
import { visitorTimeZone } from "../services/visitor-time-zone";
import { ONE_MINUTE, pageData } from "../services/page-data-cache";

/** The events someone publishes, with where each one stands. */
export async function loader({ request, context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext);
  const user = await getCurrentUser(createAuthService(env, request), request);
  if (!user) return { signedIn: false as const };
  const plan = await createPlanRepository(env).of(user.id);
  const featured = createFeaturedEvents(env);
  const [submissions, featuredIds, featuredLeft] = await Promise.all([createEventSubmissions(env).list(user.id), featured.ofUser(user.id), featured.left(user.id, plan)]);
  // The counts are part of Pro: without it they do not leave the server.
  const visible = PLAN_LIMITS[plan].statistics ? submissions : submissions.map((submission) => ({ ...submission, opened: 0, saved: 0 }));
  const covers = await createSubmissionCovers(env).of(submissions);
  return { signedIn: true as const, owner: user.id, submissions: visible, covers, plan, featuredIds, featuredLeft };
}

export function clientLoader({ request, serverLoader }: Route.ClientLoaderArgs) {
  const { pathname, search } = new URL(request.url);
  return pageData.remember(pathname + search, serverLoader, { maxAgeMs: ONE_MINUTE });
}
clientLoader.hydrate = true as const;

/** Delete one, or put one on top of the searches. */
export async function action({ request, context }: Route.ActionArgs) {
  const cloudflare = context.get(cloudflareContext);
  const { env } = cloudflare;
  const user = await requireUserOrRefuse(createAuthService(env, request), request);
  const form = await request.formData();
  const id = form.get("id");
  if (typeof id !== "string") throw data(null, { status: 400 });
  if (form.get("intent") === "feature") {
    const plan = await createPlanRepository(env).of(user.id);
    const today = dayIn(new Date(), visitorTimeZone(cloudflare, request));
    const result = await createFeaturedEvents(env).feature(user.id, plan, id, today, createEventSubmissions(env));
    return redirect(result === "done" ? "/my-events?featured=1" : result === "waiting" ? "/my-events?featured=soon" : "/my-events");
  }
  const submissions = createEventSubmissions(env);
  const neverOnline = (await submissions.find(user.id, id))?.publishedAt === null;
  await submissions.remove(user.id, id);
  if (neverOnline) await createFeaturedEvents(env).forget(id);
  return redirect("/my-events?deleted=1");
}

export default function MyEventsPage({ loaderData }: Route.ComponentProps) {
  const { organiser: t, plans } = useMessages();
  const [searchParams] = useSearchParams();
  if (!loaderData.signedIn) return <SignInRequired title={t.gateTitle} body={t.gateBody} />;
  const { owner, submissions, covers, plan, featuredIds, featuredLeft } = loaderData;
  const featured = searchParams.get("featured");
  const notice = searchParams.has("sent")
    ? featured
      ? plans.featured.sentToo
      : t.sentNotice
    : searchParams.has("deleted")
      ? t.deletedNotice
      : featured
        ? plans.featured[featured === "soon" ? "waiting" : "done"]
        : null;
  const empty = submissions.length === 0;
  return (
    <section className={`animate-fade-in mx-auto grid w-full max-w-2xl gap-4 md:gap-6 ${empty ? firstEventScreen : ""}`}>
      {/* On a phone the tab already says where we are: the title is only for screen readers. */}
      <header className="flex items-center justify-between gap-4 md:items-end">
        <div className="grid gap-1">
          <h1 className="text-2xl font-extrabold tracking-tight max-md:sr-only">{t.listTitle}</h1>
          {!empty && <p className="text-sm text-muted">{t.listIntro}</p>}
        </div>
        {!empty && (
          <ButtonLink to="/my-events/new" viewTransition className="nudge shrink-0">
            <PlusIcon className="size-4" />
            {t.add}
          </ButtonLink>
        )}
      </header>
      {notice && <Notice role="status">{notice}</Notice>}
      <DraftCard owner={owner} />
      {empty ? (
        <FirstEvent />
      ) : (
        <div className="divide-y divide-separator">
          {submissions.map((submission) => (
            <MyEventCard key={submission.id} submission={submission} illustration={covers[submission.id] ?? null} plan={plan} featured={featuredIds.includes(submission.id)} featuredLeft={featuredLeft} />
          ))}
        </div>
      )}
    </section>
  );
}

/** On a phone the invitation fills the screen between the header and the tabs, without scrolling. */
const firstEventScreen = "max-md:min-h-[calc(100dvh-16.25rem-env(safe-area-inset-top))] max-md:content-center";

/** Before the first event: what publishing gives, the three steps, and one clear way to start. */
function FirstEvent() {
  const t = useMessages().organiser;
  return (
    <Card className="gap-6 p-6 max-md:gap-5 max-md:bg-transparent max-md:p-0 max-md:shadow-none md:p-8">
      <Card.Header className="gap-4">
        <span className="grid size-14 max-md:hidden place-items-center rounded-2xl bg-accent-soft text-accent-soft-foreground">
          <ImageIcon className="size-7" />
        </span>
        <div className="grid gap-1.5">
          <Card.Title className="text-xl font-extrabold tracking-tight">{t.emptyTitle}</Card.Title>
          <Card.Description className="text-[0.9375rem] leading-relaxed">{t.emptyBody}</Card.Description>
        </div>
      </Card.Header>
      <ol className="grid gap-4">
        {t.emptySteps.map(([title, body], index) => (
          <li key={title} className="grid grid-cols-[2rem_1fr] items-start gap-3">
            <span className="grid size-8 place-items-center rounded-full border border-border-strong text-sm font-bold tabular-nums">{index + 1}</span>
            <div className="grid gap-0.5 pt-1">
              <span className="font-semibold">{title}</span>
              {/* A very short phone keeps the three steps and the button in view, without the explanations. */}
              <span className="text-sm text-muted [@media(max-height:600px)]:hidden">{body}</span>
            </div>
          </li>
        ))}
      </ol>
      <ButtonLink to="/my-events/new" viewTransition size="lg" fullWidth className="nudge">
        <PlusIcon className="size-5" />
        {t.add}
      </ButtonLink>
    </Card>
  );
}
