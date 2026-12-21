import { Button, Card, Chip } from "@heroui/react";
import { Form, redirect, useSearchParams } from "react-router";

import type { Route } from "./+types/account";
import { cloudflareContext } from "../../server/cloudflare-context";
import { CheckIcon, LogOutIcon, UserIcon } from "../components/icons";
import { ButtonLink } from "../components/ui/button-link";
import { Notice } from "../components/ui/notice";
import { useMessages } from "../hooks/use-messages";
import { callAuthEndpoint, cookieHeaders } from "../services/auth/auth-endpoint";
import { requireUser } from "../services/auth/current-user";
import { createAuthService, createReviewers } from "../services/container";

/** Only for signed-in people: anonymous visitors are sent to sign in first. */
export async function loader({ request, context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext);
  const user = await requireUser(createAuthService(env, request), request);
  return { email: user.email, reviewer: createReviewers(env).includes(user) };
}

/** Sign out: clears the session in the database and the cookie in the browser. */
export async function action({ request, context }: Route.ActionArgs) {
  const auth = createAuthService(context.get(cloudflareContext).env, request);
  const result = await callAuthEndpoint(auth, request, "/sign-out", {});
  return redirect("/", { headers: result.ok ? cookieHeaders(result.setCookie) : undefined });
}

export default function AccountPage({ loaderData }: Route.ComponentProps) {
  const t = useMessages();
  const [searchParams] = useSearchParams();

  return (
    <section className="animate-fade-in mx-auto grid w-full max-w-md gap-5">
      <h1 className="text-2xl font-extrabold tracking-tight">{t.auth.accountTitle}</h1>
      {searchParams.has("welcome") && <Notice role="status">{t.auth.welcome}</Notice>}
      <Card className="gap-4 p-5">
        <Card.Header className="flex-row items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-accent-soft text-accent-soft-foreground">
            <UserIcon className="size-5" />
          </span>
          <dl className="grid min-w-0 gap-0.5">
            <dt className="text-xs text-muted">{t.auth.email}</dt>
            <dd className="font-semibold break-all">{loaderData.email}</dd>
          </dl>
        </Card.Header>
        <Chip color="success" variant="soft" size="sm" className="justify-self-start">
          <CheckIcon className="size-3.5" />
          {t.auth.emailConfirmed}
        </Chip>
      </Card>
      {loaderData.reviewer && (
        <ButtonLink to="/review" variant="secondary" fullWidth viewTransition>
          {t.organiser.review.title}
        </ButtonLink>
      )}
      <Form method="post">
        <Button type="submit" variant="danger-soft" fullWidth>
          <LogOutIcon className="size-4" />
          {t.auth.signOut}
        </Button>
      </Form>
    </section>
  );
}
