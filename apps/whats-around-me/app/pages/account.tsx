import { data, Form, redirect, useSearchParams } from "react-router";

import type { Route } from "./+types/account";
import { cloudflareContext } from "../../server/cloudflare-context";
import { SignInSettings, type TwoFactorStep } from "../components/auth/sign-in-settings";
import { LogOutIcon } from "../components/icons";
import { PlanSettings } from "../components/plans/plan-settings";
import { Notice } from "../components/ui/notice";
import { useMessages } from "../hooks/use-messages";
import { callAuthEndpoint, cookieHeaders } from "../services/auth/auth-endpoint";
import { requireUser } from "../services/auth/current-user";
import { parseAppCode, twoFactorError, type TwoFactorError } from "../services/auth/two-factor";
import { createAccountSecurity, createAuthService, createSubscriptionRepository } from "../services/container";
import { planStatusOf } from "../services/billing/plan-status";
import { visitorTimeZone } from "../services/visitor-time-zone";

/** Only for signed-in people: anonymous visitors are sent to sign in first. */
export async function loader({ request, context }: Route.LoaderArgs) {
  const cloudflare = context.get(cloudflareContext);
  const { env } = cloudflare;
  const user = await requireUser(createAuthService(env, request), request);
  const [security, subscription] = await Promise.all([createAccountSecurity(env).status(user.id), createSubscriptionRepository(env).of(user.id)]);
  return { email: user.email, security, plan: planStatusOf(subscription, visitorTimeZone(cloudflare, request)) };
}

export type AccountActionResult = { step: TwoFactorStep; error?: TwoFactorError } | { error: TwoFactorError; step?: undefined };

/**
 * Sign out, and the steps of two-step verification. Turning it on: the password, then the app scans the QR code and
 * its first code confirms it. Until confirmed it stays off. The QR code and the backup codes travel back in the form of
 * the confirming step, so a mistyped code does not start everything again.
 */
export async function action({ request, context }: Route.ActionArgs) {
  const form = await request.formData();
  const auth = createAuthService(context.get(cloudflareContext).env, request);
  const intent = form.get("intent");

  if (intent === "two-factor-start") {
    const result = await callAuthEndpoint(auth, request, "/two-factor/enable", { password: String(form.get("password") ?? "") });
    if (!result.ok) return data<AccountActionResult>({ error: twoFactorError(result) });
    const { totpURI, backupCodes } = result.body as { totpURI: string; backupCodes: string[] };
    return data<AccountActionResult>({ step: { name: "confirm", totpURI, backupCodes } });
  }

  if (intent === "two-factor-confirm") {
    const setup = { name: "confirm" as const, totpURI: String(form.get("totpURI") ?? ""), backupCodes: form.getAll("backupCode").map(String) };
    const code = parseAppCode(form);
    if (code === null) return data<AccountActionResult>({ error: "invalidCode", step: setup });
    const result = await callAuthEndpoint(auth, request, "/two-factor/verify-totp", { code });
    if (!result.ok) return data<AccountActionResult>({ error: twoFactorError(result), step: setup });
    // Better Auth renews the session when it turns the protection on: the new cookie goes back with the page.
    return data<AccountActionResult>({ step: { name: "enabled" } }, { headers: cookieHeaders(result.setCookie) });
  }

  if (intent === "two-factor-disable") {
    const result = await callAuthEndpoint(auth, request, "/two-factor/disable", { password: String(form.get("password") ?? "") });
    if (!result.ok) return data<AccountActionResult>({ error: twoFactorError(result), step: { name: "disable" } });
    return data<AccountActionResult>({ step: { name: "disabled" } }, { headers: cookieHeaders(result.setCookie) });
  }

  const result = await callAuthEndpoint(auth, request, "/sign-out", {});
  return redirect("/", { headers: result.ok ? cookieHeaders(result.setCookie) : undefined });
}

export default function AccountPage({ loaderData, actionData }: Route.ComponentProps) {
  const t = useMessages();
  const [searchParams] = useSearchParams();

  return (
    <section className="animate-fade-in mx-auto grid w-full max-w-md gap-6">
      <h1 className="text-2xl font-extrabold tracking-tight">{t.auth.accountTitle}</h1>
      {searchParams.has("welcome") && <Notice role="status">{t.auth.welcome}</Notice>}
      {searchParams.has("started") && (
        <Notice role="status" tone="gold" title={t.plans.account.started}>
          {t.plans.account.startedBody}
        </Notice>
      )}
      <PlanSettings status={loaderData.plan} />
      <SignInSettings email={loaderData.email} security={loaderData.security} result={actionData} />
      <Form method="post" className="overflow-hidden rounded-card border border-border">
        <input type="hidden" name="intent" value="sign-out" />
        <button type="submit" className="flex min-h-14 w-full cursor-pointer items-center gap-3 px-4 font-semibold text-danger transition-colors hover:bg-danger-soft focus-visible:bg-danger-soft">
          <LogOutIcon className="size-5" />
          {t.auth.signOut}
        </button>
      </Form>
    </section>
  );
}
