import { Button } from "@heroui/react";
import { Form, Link, useSearchParams } from "react-router";

import { useMessages } from "../../hooks/use-messages";
import type { SecurityStatus } from "../../services/auth/account-security";
import type { TwoFactorError } from "../../services/auth/two-factor";
import { PasswordField } from "../forms/password-field";
import { SubmitButton } from "../forms/submit-button";
import { TextField } from "../forms/text-field";
import { CheckIcon, ChevronRightIcon } from "../icons";
import { QrCode } from "./qr-code";

/** Where the person is in turning two-step verification on or off (the account page's action returns it). */
export type TwoFactorStep =
  | { name: "confirm"; totpURI: string; backupCodes: string[] }
  | { name: "enabled" }
  | { name: "disable" }
  | { name: "disabled" };

type Props = {
  email: string;
  security: SecurityStatus;
  result?: { step?: TwoFactorStep; error?: TwoFactorError };
};

const ROW = "flex min-h-14 items-center justify-between gap-3 px-4 py-2";
const LINK_ROW = `${ROW} transition-colors hover:bg-default focus-visible:bg-default`;
const PANEL = "animate-fade-in grid gap-4 border-t border-separator px-4 pt-3 pb-5";

/**
 * The "Sign-in" list of the account page, drawn like a phone's settings: one row per thing, separated by lines.
 * Only the row being used opens below itself. Opening is a link (`?security=…`), so it works before the JavaScript loads.
 */
export function SignInSettings({ email, security, result }: Props) {
  const t = useMessages().auth;
  const [searchParams] = useSearchParams();
  const step = result?.step;
  const opened = searchParams.get("security");
  const confirming = step?.name === "confirm";
  const starting = !security.twoFactorEnabled && !confirming && (opened === "two-factor-start" || (Boolean(result?.error) && !step));
  const disabling = security.twoFactorEnabled && (opened === "two-factor-disable" || step?.name === "disable");

  return (
    <section aria-labelledby="sign-in-settings" className="grid gap-2">
      <h2 id="sign-in-settings" className="ps-0.5 text-sm font-bold text-muted">
        {t.signInGroup}
      </h2>
      <div className="overflow-hidden rounded-card border border-border">
        <div className={ROW}>
          <span>{t.email}</span>
          <span className="min-w-0 truncate text-[0.9375rem] text-muted">{email}</span>
        </div>
        <div className="border-t border-separator">
          <TwoFactorRow security={security} open={starting || confirming || disabling} pending={confirming} />
        </div>
        {starting && <PasswordPanel intent="two-factor-start" intro={t.twoFactor.confirmFirst} submit={t.twoFactor.continue} error={result?.error} />}
        {step?.name === "confirm" && <ConfirmPanel totpURI={step.totpURI} backupCodes={step.backupCodes} error={result?.error} />}
        {disabling && <PasswordPanel intent="two-factor-disable" intro={t.twoFactor.disableIntro} submit={t.twoFactor.disable} error={result?.error} danger />}
      </div>
      <Caption security={security} step={step} />
    </section>
  );
}

/** The row itself: closed, it is a link that opens it; open, it is a heading for what is below. */
function TwoFactorRow({ security, open, pending }: { security: SecurityStatus; open: boolean; pending: boolean }) {
  const t = useMessages().auth.twoFactor;
  if (!security.hasPassword) {
    return (
      <div className={ROW}>
        <span>{t.title}</span>
        <span className="text-[0.9375rem] text-muted">{t.viaProvider}</span>
      </div>
    );
  }
  const value = security.twoFactorEnabled ? (
    <span className="flex items-center gap-1 font-semibold text-success">
      <CheckIcon className="size-4" />
      {t.on}
    </span>
  ) : (
    <span className="text-muted">{pending ? t.pending : t.off}</span>
  );
  if (open) {
    return (
      <div className={`${ROW} font-bold`}>
        <span>{t.title}</span>
        <span className="text-[0.9375rem] font-normal">{value}</span>
      </div>
    );
  }
  return (
    <Link to={`?security=${security.twoFactorEnabled ? "two-factor-disable" : "two-factor-start"}`} replace preventScrollReset className={LINK_ROW}>
      <span>{t.title}</span>
      <span className="flex items-center gap-1.5 text-[0.9375rem]">
        {value}
        <ChevronRightIcon className="size-4 text-muted" />
      </span>
    </Link>
  );
}

/** The password, the proof needed to turn the protection on or off. */
function PasswordPanel({ intent, intro, submit, error, danger = false }: { intent: string; intro: string; submit: string; error?: TwoFactorError; danger?: boolean }) {
  const t = useMessages().auth.twoFactor;
  return (
    <Form method="post" className={PANEL} noValidate>
      <input type="hidden" name="intent" value={intent} />
      <p className="text-sm text-muted">{intro}</p>
      <PasswordField autoComplete="current-password" error={error && t.errors[error]} />
      <div className="flex items-center gap-2">
        {danger ? (
          <Button type="submit" variant="danger-soft" size="lg" className="flex-1">
            {submit}
          </Button>
        ) : (
          <div className="flex-1">
            <SubmitButton>{submit}</SubmitButton>
          </div>
        )}
        <Link to="?" replace preventScrollReset className="rounded-field px-4 py-3 font-semibold transition-colors hover:bg-default">
          {t.cancel}
        </Link>
      </div>
    </Form>
  );
}

/** Scan the code (or type the key), keep the backup codes, then type the first code of the app to turn it on. */
function ConfirmPanel({ totpURI, backupCodes, error }: { totpURI: string; backupCodes: string[]; error?: TwoFactorError }) {
  const t = useMessages().auth.twoFactor;
  const key = new URL(totpURI).searchParams.get("secret") ?? "";

  return (
    <Form method="post" className={PANEL} noValidate>
      <input type="hidden" name="intent" value="two-factor-confirm" />
      <input type="hidden" name="totpURI" value={totpURI} />
      {backupCodes.map((code) => (
        <input key={code} type="hidden" name="backupCode" value={code} />
      ))}

      <p className="text-sm text-muted">{t.scanText}</p>
      <div className="flex items-center gap-4">
        <QrCode value={totpURI} label={t.qrLabel} />
        <p className="min-w-0 text-sm text-muted">
          {t.manualKey} <code className="font-mono text-sm break-all text-foreground select-all">{key.match(/.{1,4}/g)?.join(" ")}</code>
        </p>
      </div>

      <p className="text-sm text-muted">{t.backupText}</p>
      <ul aria-label={t.backupTitle} className="grid grid-cols-2 gap-x-4 gap-y-1 rounded-field bg-surface-secondary px-3 py-2.5 font-mono text-sm select-all">
        {backupCodes.map((code) => (
          <li key={code}>{code}</li>
        ))}
      </ul>

      <TextField name="code" label={t.confirmTitle} required autoComplete="one-time-code" inputMode="numeric" maxLength={7} error={error && t.errors[error]} />
      <SubmitButton>{t.turnOn}</SubmitButton>
    </Form>
  );
}

/** One line under the list: what the protection does, or what just changed. */
function Caption({ security, step }: { security: SecurityStatus; step?: TwoFactorStep }) {
  const t = useMessages().auth.twoFactor;
  if (step?.name === "enabled" || step?.name === "disabled") {
    return (
      <p role="status" className="animate-fade-in ps-0.5 text-sm font-semibold">
        {step.name === "enabled" ? t.enabledNotice : t.disabledNotice}
      </p>
    );
  }
  const text = !security.hasPassword ? t.socialOnly : security.twoFactorEnabled ? t.onHint : t.offHint;
  return <p className="ps-0.5 text-sm text-muted">{text}</p>;
}
