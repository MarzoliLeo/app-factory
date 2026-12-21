import { Button, Card, Chip } from "@heroui/react";
import { data, Form, redirect, useSearchParams } from "react-router";

import type { Route } from "./+types/account";
import { cloudflareContext } from "../../server/cloudflare-context";
import { TwoFactorSettings, type TwoFactorStep } from "../components/auth/two-factor-settings";
import { CheckIcon, LogOutIcon, UserIcon } from "../components/icons";
import { Notice } from "../components/ui/notice";
import { useMessages } from "../hooks/use-messages";
import { callAuthEndpoint, cookieHeaders } from "../services/auth/auth-endpoint";
import { requireUser } from "../services/auth/current-user";
import { parseAppCode, twoFactorError, type TwoFactorError } from "../services/auth/two-factor";
import { createAccountSecurity, createAuthService } from "../services/container";

/** Only for signed-in people: anonymous visitors are sent to sign in first. */
export async function loader({ request, context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext);
  const user = await requireUser(createAuthService(env, request), request);
  return { email: user.email, security: await createAccountSecurity(env).status(user.id) };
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
      <TwoFactorSettings security={loaderData.security} result={actionData} />
      <Form method="post">
        <input type="hidden" name="intent" value="sign-out" />
        <Button type="submit" variant="danger-soft" fullWidth>
          <LogOutIcon className="size-4" />
          {t.auth.signOut}
        </Button>
      </Form>
    </section>
  );
}
