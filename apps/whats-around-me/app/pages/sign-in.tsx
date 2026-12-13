import { data, Form, Link, redirect, useSearchParams } from "react-router";

import type { Route } from "./+types/sign-in";
import { cloudflareContext } from "../../server/cloudflare-context";
import { AuthCard } from "../components/auth/auth-card";
import { SocialButtons } from "../components/auth/social-buttons";
import { FormAlert } from "../components/forms/form-alert";
import { PasswordField } from "../components/forms/password-field";
import { SubmitButton } from "../components/forms/submit-button";
import { TextField } from "../components/forms/text-field";
import { MailIcon } from "../components/icons";
import { useMessages } from "../hooks/use-messages";
import { callAuthEndpoint, cookieHeaders } from "../services/auth/auth-endpoint";
import { parseCredentials, type CredentialsError } from "../services/auth/credentials";
import { isSocialProvider } from "../services/auth/social-providers";
import { startSocialSignIn } from "../services/auth/social-sign-in";
import { availableSocialProviders, createAuthService } from "../services/container";
import { safeRedirectTarget } from "../services/security/safe-redirect";

const ERROR_BY_CODE: Record<string, CredentialsError> = {
  INVALID_EMAIL_OR_PASSWORD: "invalidCredentials",
  EMAIL_NOT_VERIFIED: "emailNotVerified",
};

export function loader({ request, context }: Route.LoaderArgs) {
  const socialFailed = new URL(request.url).searchParams.get("error") === "social";
  return { providers: availableSocialProviders(context.get(cloudflareContext).env), socialFailed };
}

/** Sign-in. On success the session cookie is set (valid one year) and the visitor goes back where they were. */
export async function action({ request, context }: Route.ActionArgs) {
  const form = await request.formData();
  const target = safeRedirectTarget(form.get("redirectTo"));
  const auth = createAuthService(context.get(cloudflareContext).env, request);

  const provider = form.get("provider");
  if (form.get("intent") === "social" && isSocialProvider(provider)) {
    return startSocialSignIn(auth, request, provider, target);
  }

  const credentials = parseCredentials(form);
  // Wrong format: answer like a wrong password, without revealing which rule failed.
  if (!credentials.ok) return data({ error: "invalidCredentials" as CredentialsError, email: credentials.email });

  const result = await callAuthEndpoint(auth, request, "/sign-in/email", {
    email: credentials.email,
    password: credentials.password,
    rememberMe: true,
  });

  if (result.ok) return redirect(target, { headers: cookieHeaders(result.setCookie) });
  const error: CredentialsError = result.status === 429 ? "tooManyAttempts" : (ERROR_BY_CODE[result.code ?? ""] ?? "generic");
  if (error === "generic") console.error("Sign-in failed", result);
  return data({ error, email: credentials.email });
}

export default function SignInPage({ loaderData, actionData }: Route.ComponentProps) {
  const t = useMessages();
  const [searchParams] = useSearchParams();
  const error = actionData?.error ?? (loaderData.socialFailed ? "social" : null);

  return (
    <AuthCard mode="sign-in">
      {searchParams.get("reason") === "save" && !error && (
        <p className="rounded-control bg-accent-soft px-3 py-2 text-sm font-semibold text-accent-ink">{t.gate.saveNotice}</p>
      )}
      {searchParams.get("reset") === "done" && !error && (
        <p role="status" className="rounded-control bg-accent-soft px-3 py-2 text-sm font-semibold text-accent-ink">
          {t.auth.resetDone}
        </p>
      )}
      {error && <FormAlert>{t.auth.errors[error]}</FormAlert>}
      <SocialButtons providers={loaderData.providers} />
      <Form method="post" className="grid gap-4" noValidate>
        <input type="hidden" name="redirectTo" value={searchParams.get("redirectTo") ?? "/"} />
        <TextField
          id="email"
          name="email"
          type="email"
          label={t.auth.email}
          icon={<MailIcon className="size-[1.1em]" />}
          required
          autoComplete="email"
          defaultValue={actionData?.email}
        />
        <div className="grid gap-1.5">
          <PasswordField autoComplete="current-password" />
          <Link to="/forgot-password" viewTransition className="justify-self-end text-sm font-semibold text-accent-ink hover:text-ink">
            {t.auth.forgotPassword}
          </Link>
        </div>
        <SubmitButton>{t.auth.signInSubmit}</SubmitButton>
      </Form>
    </AuthCard>
  );
}
