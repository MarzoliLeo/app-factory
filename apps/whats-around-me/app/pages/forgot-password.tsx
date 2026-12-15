import { data, Form, Link } from "react-router";

import type { Route } from "./+types/forgot-password";
import { cloudflareContext } from "../../server/cloudflare-context";
import { AuthCard } from "../components/auth/auth-card";
import { CheckEmailPanel } from "../components/auth/check-email-panel";
import { Notice } from "../components/ui/notice";
import { SubmitButton } from "../components/forms/submit-button";
import { TextField } from "../components/forms/text-field";
import { MailIcon } from "../components/icons";
import { useMessages } from "../hooks/use-messages";
import { callAuthEndpoint } from "../services/auth/auth-endpoint";
import { parseEmail, type CredentialsError } from "../services/auth/credentials";
import { createAuthService } from "../services/container";

/** Where the link in the email leads, after Better Auth has checked it: the page that asks for the new password. */
const RESET_PAGE = "/reset-password";

type ActionResult = { status: "sent"; email: string } | { status: "error"; error: CredentialsError; email: string };

/**
 * Forgotten password, step 1: the email address. The answer is the same whether or not the address has an account,
 * so nobody can use this page to find out who is registered.
 */
export async function action({ request, context }: Route.ActionArgs) {
  const { email, valid } = parseEmail(await request.formData());
  if (!valid) return data({ status: "error", error: "invalidEmail", email } satisfies ActionResult);

  const auth = createAuthService(context.get(cloudflareContext).env, request);
  const result = await callAuthEndpoint(auth, request, "/request-password-reset", { email, redirectTo: RESET_PAGE });
  if (!result.ok && result.status === 429) return data({ status: "error", error: "tooManyAttempts", email } satisfies ActionResult);
  if (!result.ok) console.error("Password reset request failed", result);
  return { status: "sent", email } satisfies ActionResult;
}

export default function ForgotPasswordPage({ actionData }: Route.ComponentProps) {
  const t = useMessages();
  const result = actionData as ActionResult | undefined;

  if (result?.status === "sent") {
    return (
      <CheckEmailPanel title={t.auth.checkEmailTitle} body={t.auth.recoverSentBody(result.email)}>
        <Link to="/sign-in" viewTransition className="text-sm font-bold text-accent-soft-foreground hover:text-foreground">
          {t.auth.backToSignIn}
        </Link>
      </CheckEmailPanel>
    );
  }

  return (
    <AuthCard mode="recover">
      <Form method="post" className="grid gap-4" noValidate>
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
        <SubmitButton>{t.auth.recoverSubmit}</SubmitButton>
      </Form>
    </AuthCard>
  );
}
