import { data, Form, redirect, useSearchParams } from "react-router";

import type { Route } from "./+types/account";
import { cloudflareContext } from "../../server/cloudflare-context";
import { SignInSettings, type TwoFactorStep } from "../components/auth/sign-in-settings";
import { LegalLinks } from "../components/legal/legal-links";
import { LogOutIcon } from "../components/icons";
import { PlanSettings } from "../components/plans/plan-settings";
import { Notice } from "../components/ui/notice";
import { useMessages } from "../hooks/use-messages";
import type { RedeemResult } from "../models/promotion";
import { callAuthEndpoint, cookieHeaders } from "../services/auth/auth-endpoint";
import { requireUser, requireUserOrRefuse } from "../services/auth/current-user";
import { parseAppCode, twoFactorError, type TwoFactorError } from "../services/auth/two-factor";
import { createAccountSecurity, createAuthService, createPromoCodes, createSubscriptionRepository } from "../services/container";
import { planStatusOf } from "../services/billing/plan-status";
import { visitorTimeZone } from "../services/visitor-time-zone";

/** Only for signed-in people: anonymous visitors are sent to sign in first. */
export async function loader({ request, context }: Route.LoaderArgs) {
  const cloudflare = context.get(cloudflareContext);
  const { env } = cloudflare;
  const user = await requireUser(createAuthService(env, request), request);
  const [security, subscription, promoUntil] = await Promise.all([
    createAccountSecurity(env).status(user.id),
    createSubscriptionRepository(env).of(user.id),
    createPromoCodes(env).until(user.id, new Date()),
  ]);
  return { email: user.email, security, plan: planStatusOf(subscription, promoUntil, visitorTimeZone(cloudflare, request)) };
}

/** What went wrong with a promotional code. */
type PromoResult = { promo: RedeemResult };

export type AccountActionResult = { step: TwoFactorStep; error?: TwoFactorError } | { error: TwoFactorError; step?: undefined };

/**
 * Sign out, the promotional code, and the steps of two-step verification. Turning it on: the password, then the app scans the QR code and
 * its first code confirms it. Until confirmed it stays off. The QR code and the backup codes travel back in the form of
 * the confirming step, so a mistyped code does not start everything again.
 */
export async function action({ request, context }: Route.ActionArgs) {
  const form = await request.formData();
  const { env } = context.get(cloudflareContext);
  const auth = createAuthService(env, request);
  const intent = form.get("intent");

  if (intent === "redeem-code") {
    const user = await requireUserOrRefuse(auth, request);
    const promo = await createPromoCodes(env).redeem(user.id, String(form.get("code") ?? "").slice(0, 40), new Date());
    return promo === "done" ? redirect("/account?redeemed=1") : data<PromoResult>({ promo });
  }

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
  const promo = actionData && "promo" in actionData ? actionData.promo : undefined;
  const security = actionData && !("promo" in actionData) ? actionData : undefined;
  const news = searchParams.has("started") ? t.plans.account.started : searchParams.has("redeemed") ? t.plans.promo.redeemed : null;

  return (
    <section className="animate-fade-in mx-auto grid w-full max-w-md gap-6">
      <h1 className="text-2xl font-extrabold tracking-tight">{t.auth.accountTitle}</h1>
      {searchParams.has("welcome") && <Notice role="status">{t.auth.welcome}</Notice>}
      {news && (
        <Notice role="status" tone="gold" title={news}>
          {t.plans.account.startedBody}
        </Notice>
      )}
      <PlanSettings status={loaderData.plan} promo={promo} />
      <SignInSettings email={loaderData.email} security={loaderData.security} result={security} />
      <Form method="post" className="overflow-hidden rounded-card border border-border">
        <input type="hidden" name="intent" value="sign-out" />
        <button type="submit" className="flex min-h-14 w-full cursor-pointer items-center gap-3 px-4 font-semibold text-danger transition-colors hover:bg-danger-soft focus-visible:bg-danger-soft">
          <LogOutIcon className="size-5" />
          {t.auth.signOut}
        </button>
      </Form>
      <p className="flex justify-center">
        <LegalLinks />
      </p>
    </section>
  );
}
