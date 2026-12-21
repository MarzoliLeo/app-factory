import { Checkbox } from "@heroui/react";
import { data, Form, Link, redirect, useSearchParams } from "react-router";

import type { Route } from "./+types/two-factor";
import { cloudflareContext } from "../../server/cloudflare-context";
import { AuthCard } from "../components/auth/auth-card";
import { SubmitButton } from "../components/forms/submit-button";
import { TextField } from "../components/forms/text-field";
import { Notice } from "../components/ui/notice";
import { useMessages } from "../hooks/use-messages";
import { callAuthEndpoint, cookieHeaders } from "../services/auth/auth-endpoint";
import { parseAppCode, parseBackupCode, twoFactorError, type TwoFactorError } from "../services/auth/two-factor";
import { createAuthService } from "../services/container";
import { safeRedirectTarget } from "../services/security/safe-redirect";

/**
 * Sign-in, second step, for accounts with two-step verification: after the right password, the 6-digit code of the
 * authenticator app, or one of the backup codes. Better Auth links the two steps with a cookie valid 10 minutes.
 */
export async function action({ request, context }: Route.ActionArgs) {
  const form = await request.formData();
  const target = safeRedirectTarget(form.get("redirectTo"));
  const backup = form.get("method") === "backup";
  const code = backup ? parseBackupCode(form) : parseAppCode(form);
  if (code === null) return data({ error: "invalidCode" as TwoFactorError });

  const auth = createAuthService(context.get(cloudflareContext).env, request);
  const result = backup
    ? await callAuthEndpoint(auth, request, "/two-factor/verify-backup-code", { code })
    : await callAuthEndpoint(auth, request, "/two-factor/verify-totp", { code, trustDevice: form.get("trustDevice") === "on" });
  if (result.ok) return redirect(target, { headers: cookieHeaders(result.setCookie) });
  return data({ error: twoFactorError(result) });
}

export default function TwoFactorPage({ actionData }: Route.ComponentProps) {
  const t = useMessages();
  const [searchParams] = useSearchParams();
  const backup = searchParams.get("method") === "backup";
  const error = actionData?.error;
  // The other method is a link (`?method=backup`), so it works also before the page's JavaScript has loaded.
  const otherMethod = new URLSearchParams(searchParams);
  if (backup) otherMethod.delete("method");
  else otherMethod.set("method", "backup");

  return (
    <AuthCard mode="two-factor">
      {error && <Notice tone="warning" role="alert">{t.auth.twoFactor.errors[error]}</Notice>}
      <Form method="post" className="grid gap-4" noValidate key={backup ? "backup" : "app"}>
        <input type="hidden" name="redirectTo" value={searchParams.get("redirectTo") ?? "/"} />
        <input type="hidden" name="method" value={backup ? "backup" : "app"} />
        <TextField
          name="code"
          label={backup ? t.auth.twoFactor.backupCode : t.auth.twoFactor.appCode}
          hint={backup ? t.auth.twoFactor.backupCodeHint : t.auth.twoFactor.appCodeHint}
          required
          autoComplete="one-time-code"
          inputMode={backup ? "text" : "numeric"}
          maxLength={backup ? 11 : 7}
        />
        {!backup && (
          <Checkbox name="trustDevice" value="on">
            <Checkbox.Content className="items-start">
              <Checkbox.Control className="mt-0.5 border border-border-strong">
                <Checkbox.Indicator />
              </Checkbox.Control>
              <span className="text-sm leading-snug">{t.auth.twoFactor.trustDevice}</span>
            </Checkbox.Content>
          </Checkbox>
        )}
        <SubmitButton>{t.auth.twoFactor.verify}</SubmitButton>
      </Form>
      <Link to={`?${otherMethod}`} replace preventScrollReset className="justify-self-start text-sm font-semibold text-accent-soft-foreground hover:text-foreground">
        {backup ? t.auth.twoFactor.useApp : t.auth.twoFactor.useBackup}
      </Link>
    </AuthCard>
  );
}
