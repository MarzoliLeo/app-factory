import { Card } from "@heroui/react";
import { data, redirect, useSearchParams } from "react-router";

import type { Route } from "./+types/my-events";
import { cloudflareContext } from "../../server/cloudflare-context";
import { SignInRequired } from "../components/auth/sign-in-required";
import { ImageIcon, PlusIcon } from "../components/icons";
import { MyEventCard } from "../components/organiser/my-event-card";
import { ButtonLink } from "../components/ui/button-link";
import { Notice } from "../components/ui/notice";
import { useMessages } from "../hooks/use-messages";
import { getCurrentUser, requireUserOrRefuse } from "../services/auth/current-user";
import { createAuthService, createEventSubmissions } from "../services/container";

/** The events someone publishes, with where each one stands. */
export async function loader({ request, context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext);
  const user = await getCurrentUser(createAuthService(env, request), request);
  if (!user) return { signedIn: false as const };
  return { signedIn: true as const, submissions: await createEventSubmissions(env).list(user.id) };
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
  const { submissions } = loaderData;
  const notice = searchParams.has("sent") ? t.sentNotice : searchParams.has("deleted") ? t.deletedNotice : null;
  const empty = submissions.length === 0;
  return (
    <section className="animate-fade-in mx-auto grid w-full max-w-2xl gap-6">
      <header className="flex flex-wrap items-end justify-between gap-x-4 gap-y-3">
        <div className="grid gap-1">
          <h1 className="text-2xl font-extrabold tracking-tight">{t.listTitle}</h1>
          {!empty && <p className="text-sm text-muted">{t.listIntro}</p>}
        </div>
        {!empty && (
          <ButtonLink to="/my-events/new" viewTransition>
            <PlusIcon className="size-4" />
            {t.add}
          </ButtonLink>
        )}
      </header>
      {notice && <Notice role="status">{notice}</Notice>}
      {empty ? (
        <FirstEvent />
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

/** Before the first event: what publishing gives, the three steps, and one clear way to start. */
function FirstEvent() {
  const t = useMessages().organiser;
  return (
    <Card className="gap-6 p-6 md:p-8">
      <Card.Header className="gap-4">
        <span className="grid size-14 place-items-center rounded-2xl bg-accent-soft text-accent-soft-foreground">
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
              <span className="text-sm text-muted">{body}</span>
            </div>
          </li>
        ))}
      </ol>
      <ButtonLink to="/my-events/new" viewTransition size="lg" fullWidth>
        <PlusIcon className="size-5" />
        {t.add}
      </ButtonLink>
    </Card>
  );
}
