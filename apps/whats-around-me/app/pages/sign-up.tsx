import { Form, useSearchParams } from "react-router";

import type { Route } from "./+types/sign-up";
import { cloudflareContext } from "../../server/cloudflare-context";
import { AuthCard } from "../components/auth/auth-card";
import { CheckEmailPanel } from "../components/auth/check-email-panel";
import { SocialButtons } from "../components/auth/social-buttons";
import { LegalSentence } from "../components/legal/legal-links";
import { Notice } from "../components/ui/notice";
import { PasswordField } from "../components/forms/password-field";
import { SubmitButton } from "../components/forms/submit-button";
import { TextField } from "../components/forms/text-field";
import { MailIcon } from "../components/icons";
import { useMessages } from "../hooks/use-messages";
import { callAuthEndpoint } from "../services/auth/auth-endpoint";
import { parseCredentials, type CredentialsError } from "../services/auth/credentials";
import { isSocialProvider } from "../services/auth/social-providers";
import { startSocialSignIn } from "../services/auth/social-sign-in";
import { availableSocialProviders, createAuthService } from "../services/container";
import { safeRedirectTarget } from "../services/security/safe-redirect";

const AFTER_SIGN_UP = "/account?welcome=1";

export function loader({ context }: Route.LoaderArgs) {
  return { providers: availableSocialProviders(context.get(cloudflareContext).env) };
}

type ActionResult = { status: "check-email"; email: string } | { status: "error"; error: CredentialsError; email: string };

/** Email and password, then a link by email; or straight through with Google / Microsoft. Both end where the visitor was going. */
export async function action({ request, context }: Route.ActionArgs) {
  const form = await request.formData();
  const target = safeRedirectTarget(form.get("redirectTo"), AFTER_SIGN_UP);
  const auth = createAuthService(context.get(cloudflareContext).env, request);

  const provider = form.get("provider");
  if (form.get("intent") === "social" && isSocialProvider(provider)) {
    return startSocialSignIn(auth, request, provider, target);
  }

  const credentials = parseCredentials(form);
  if (!credentials.ok) return { status: "error", error: credentials.error, email: credentials.email } satisfies ActionResult;

  const result = await callAuthEndpoint(auth, request, "/sign-up/email", {
    email: credentials.email,
    password: credentials.password,
    name: "", // profiles are anonymous
    callbackURL: target,
  });

  if (!result.ok && result.status === 429) {
    return { status: "error", error: "tooManyAttempts", email: credentials.email } satisfies ActionResult;
  }
  // Already registered: same answer as a new sign-up, so nobody can find out which emails have an account.
  if (result.ok || result.code === "USER_ALREADY_EXISTS" || result.code === "USER_ALREADY_EXISTS_USE_ANOTHER_EMAIL") {
    return { status: "check-email", email: credentials.email } satisfies ActionResult;
  }
  console.error("Sign-up failed", result);
  return { status: "error", error: "generic", email: credentials.email } satisfies ActionResult;
}

export default function SignUpPage({ loaderData, actionData }: Route.ComponentProps) {
  const t = useMessages();
  const redirectTo = useSearchParams()[0].get("redirectTo");
  const result = actionData as ActionResult | undefined;

  if (result?.status === "check-email") {
    return <CheckEmailPanel title={t.auth.checkEmailTitle} body={t.auth.checkEmailBody(result.email)} />;
  }

  return (
    <AuthCard mode="sign-up">
      <SocialButtons providers={loaderData.providers} redirectTo={redirectTo} />
      <Form method="post" className="grid gap-4" noValidate>
        {redirectTo && <input type="hidden" name="redirectTo" value={redirectTo} />}
        {result?.status === "error" && <Notice tone="warning" role="alert">{t.auth.errors[result.error]}</Notice>}
        <TextField
          name="email"
          type="email"
          label={t.auth.email}
          icon={<MailIcon className="size-4" />}
          required
          autoComplete="email"
          defaultValue={result?.email}
        />
        <PasswordField autoComplete="new-password" hint={t.auth.passwordHint} />
        <SubmitButton>{t.auth.signUpSubmit}</SubmitButton>
      </Form>
      <p className="text-sm text-muted">
        <LegalSentence parts={t.legal.signUp} />
      </p>
    </AuthCard>
  );
}
