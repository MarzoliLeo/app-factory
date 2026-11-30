import { Form, redirect, useSearchParams } from "react-router";

import type { Route } from "./+types/account";
import { cloudflareContext } from "../../server/cloudflare-context";
import { useMessages } from "../hooks/use-messages";
import { callAuthEndpoint, cookieHeaders } from "../services/auth/auth-endpoint";
import { requireUser } from "../services/auth/current-user";
import { createAuthService } from "../services/container";

/** Only for signed-in people: anonymous visitors are sent to sign in first. */
export async function loader({ request, context }: Route.LoaderArgs) {
  const auth = createAuthService(context.get(cloudflareContext).env, request);
  const user = await requireUser(auth, request);
  return { email: user.email };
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
    <section className="animate-fade-in grid gap-5">
      <h1 className="text-2xl font-extrabold">{t.auth.accountTitle}</h1>
      {searchParams.has("welcome") && (
        <p className="rounded-control bg-accent-soft px-3 py-2 text-sm font-semibold text-accent-ink">{t.auth.welcome}</p>
      )}
      <dl className="grid gap-1 rounded-card border border-line bg-surface p-4">
        <dt className="text-xs font-bold tracking-wider text-ink-muted uppercase">{t.auth.email}</dt>
        <dd className="font-semibold break-all">{loaderData.email}</dd>
        <dd className="text-sm text-accent-ink">{t.auth.emailConfirmed}</dd>
      </dl>
      <Form method="post">
        <button type="submit" className="text-sm font-bold text-ink-muted underline underline-offset-4">
          {t.auth.signOut}
        </button>
      </Form>
    </section>
  );
}
