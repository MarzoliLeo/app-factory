import { Card, Chip } from "@heroui/react";
import { Form, useSearchParams } from "react-router";

import { useMessages } from "../../hooks/use-messages";
import type { SecurityStatus } from "../../services/auth/account-security";
import type { TwoFactorError } from "../../services/auth/two-factor";
import { PasswordField } from "../forms/password-field";
import { SubmitButton } from "../forms/submit-button";
import { TextField } from "../forms/text-field";
import { CheckIcon, ShieldIcon } from "../icons";
import { ButtonLink } from "../ui/button-link";
import { Notice } from "../ui/notice";
import { QrCode } from "./qr-code";

/** Where the person is in turning two-step verification on or off (the account page's action returns it). */
export type TwoFactorStep =
  | { name: "confirm"; totpURI: string; backupCodes: string[] }
  | { name: "enabled" }
  | { name: "disable" }
  | { name: "disabled" };

type Props = {
  security: SecurityStatus;
  result?: { step?: TwoFactorStep; error?: TwoFactorError };
};

/** The "Two-step verification" card of the account page. */
export function TwoFactorSettings({ security, result }: Props) {
  const t = useMessages().auth.twoFactor;
  const step = result?.step;

  return (
    <Card className="gap-4 p-5">
      <Card.Header className="flex-row items-start gap-3">
        <span className="grid size-11 shrink-0 place-items-center rounded-full bg-accent-soft text-accent-soft-foreground">
          <ShieldIcon className="size-5" />
        </span>
        <div className="grid min-w-0 gap-1">
          <Card.Title className="text-base font-bold">{t.title}</Card.Title>
          <Card.Description className="text-sm">{security.hasPassword ? t.explanation : t.socialOnly}</Card.Description>
        </div>
      </Card.Header>
      {result?.error && (
        <Notice tone="warning" role="alert">
          {t.errors[result.error]}
        </Notice>
      )}
      {step?.name === "enabled" && <Notice role="status">{t.enabledNotice}</Notice>}
      {step?.name === "disabled" && <Notice role="status">{t.disabledNotice}</Notice>}
      {security.hasPassword &&
        (step?.name === "confirm" ? (
          <ConfirmStep totpURI={step.totpURI} backupCodes={step.backupCodes} />
        ) : security.twoFactorEnabled ? (
          <PasswordStep key="disable" intent="two-factor-disable" opener={t.disable} submit={t.disableSubmit} startOpen={step?.name === "disable"} status={<Status />} danger />
        ) : (
          <PasswordStep key="enable" intent="two-factor-start" opener={t.enable} submit={t.continue} startOpen={Boolean(result?.error)} />
        ))}
    </Card>
  );
}

function Status() {
  const t = useMessages().auth.twoFactor;
  return (
    <Chip color="success" variant="soft" size="sm" className="justify-self-start">
      <CheckIcon className="size-3.5" />
      {t.on}
    </Chip>
  );
}

/**
 * A button that opens a short form asking for the password, the proof needed to change this setting. It is a link
 * (`?security=<intent>`), so it works also before the page's JavaScript has loaded.
 */
function PasswordStep(props: { intent: string; opener: string; submit: string; startOpen: boolean; status?: React.ReactNode; danger?: boolean }) {
  const [searchParams] = useSearchParams();
  const open = props.startOpen || searchParams.get("security") === props.intent;
  return (
    <>
      {props.status}
      {open ? (
        <Form method="post" className="animate-fade-in grid gap-4" noValidate>
          <input type="hidden" name="intent" value={props.intent} />
          <PasswordField autoComplete="current-password" />
          <SubmitButton>{props.submit}</SubmitButton>
        </Form>
      ) : (
        <ButtonLink to={`?security=${props.intent}`} replace preventScrollReset variant={props.danger ? "danger-soft" : "secondary"} className="justify-self-start">
          {props.opener}
        </ButtonLink>
      )}
    </>
  );
}

/** Scan the code (or type the key), keep the backup codes, then type the first code of the app to turn it on. */
function ConfirmStep({ totpURI, backupCodes }: { totpURI: string; backupCodes: string[] }) {
  const t = useMessages().auth.twoFactor;
  const key = new URL(totpURI).searchParams.get("secret") ?? "";

  return (
    <Form method="post" className="animate-fade-in grid gap-5" noValidate>
      <input type="hidden" name="intent" value="two-factor-confirm" />
      <input type="hidden" name="totpURI" value={totpURI} />
      {backupCodes.map((code) => (
        <input key={code} type="hidden" name="backupCode" value={code} />
      ))}

      <section className="grid gap-2">
        <h3 className="text-sm font-bold">{t.scanTitle}</h3>
        <p className="text-sm text-muted">{t.scanText}</p>
        <div className="justify-self-center p-1">
          <QrCode value={totpURI} label={t.qrLabel} />
        </div>
        <p className="text-sm text-muted">
          {t.manualKey} <code className="font-mono text-sm break-all text-foreground select-all">{key.match(/.{1,4}/g)?.join(" ")}</code>
        </p>
      </section>

      <section className="grid gap-2">
        <h3 className="text-sm font-bold">{t.backupTitle}</h3>
        <p className="text-sm text-muted">{t.backupText}</p>
        <ul aria-label={t.backupTitle} className="grid grid-cols-2 gap-x-4 gap-y-1 rounded-field border border-border bg-surface p-3 font-mono text-sm select-all">
          {backupCodes.map((code) => (
            <li key={code}>{code}</li>
          ))}
        </ul>
      </section>

      <section className="grid gap-2">
        <h3 className="text-sm font-bold">{t.confirmTitle}</h3>
        <TextField name="code" label={t.appCode} hint={t.firstCodeHint} required autoComplete="one-time-code" inputMode="numeric" maxLength={7} />
      </section>
      <SubmitButton>{t.turnOn}</SubmitButton>
    </Form>
  );
}
