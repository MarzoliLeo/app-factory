import { data, Form, Link, redirect } from "react-router";

import type { Route } from "./+types/reset-password";
import { cloudflareContext } from "../../server/cloudflare-context";
import { AuthCard } from "../components/auth/auth-card";
import { Notice } from "../components/ui/notice";
import { PasswordField } from "../components/forms/password-field";
import { SubmitButton } from "../components/forms/submit-button";
import { useMessages } from "../hooks/use-messages";
import { callAuthEndpoint } from "../services/auth/auth-endpoint";
import { parsePassword, type CredentialsError } from "../services/auth/credentials";
import { createAuthService } from "../services/container";

/**
 * Forgotten password, step 2. The link in the email goes to Better Auth, which checks it and sends the visitor here
 * with `?token=…` (or `?error=INVALID_TOKEN` when the link is expired or already used).
 */
export function loader({ request }: Route.LoaderArgs) {
  const params = new URL(request.url).searchParams;
  const token = params.get("token");
  return { token: params.get("error") || !token ? null : token };
}

export async function action({ request, context }: Route.ActionArgs) {
  const form = await request.formData();
  const token = String(form.get("token") ?? "");
  const newPassword = parsePassword(form);
  if (newPassword === null) return data({ error: "passwordLength" as CredentialsError });

  const auth = createAuthService(context.get(cloudflareContext).env, request);
  const result = await callAuthEndpoint(auth, request, "/reset-password", { token, newPassword });
  if (result.ok) return redirect("/sign-in?reset=done");
  if (result.status === 429) return data({ error: "tooManyAttempts" as CredentialsError });
  if (result.code !== "INVALID_TOKEN") console.error("Password reset failed", result);
  return data({ error: "invalidResetLink" as CredentialsError });
}

export default function ResetPasswordPage({ loaderData, actionData }: Route.ComponentProps) {
  const t = useMessages();
  const error = actionData?.error ?? (loaderData.token ? null : "invalidResetLink");

  return (
    <AuthCard mode="reset">
      {error && <Notice tone="warning" role="alert">{t.auth.errors[error]}</Notice>}
      {loaderData.token && error !== "invalidResetLink" ? (
        <Form method="post" className="grid gap-4" noValidate>
          <input type="hidden" name="token" value={loaderData.token} />
          <PasswordField autoComplete="new-password" hint={t.auth.passwordHint} />
          <SubmitButton>{t.auth.resetSubmit}</SubmitButton>
        </Form>
      ) : (
        <Link to="/forgot-password" viewTransition className="text-sm font-bold text-accent-soft-foreground hover:text-foreground">
          {t.auth.recoverSubmit}
        </Link>
      )}
    </AuthCard>
  );
}
