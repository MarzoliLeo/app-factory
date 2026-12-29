import { Form, Link, useSearchParams } from "react-router";

import { useMessages } from "../../hooks/use-messages";
import type { RedeemResult } from "../../models/promotion";
import { SubmitButton } from "../forms/submit-button";
import { TextField } from "../forms/text-field";
import { ChevronRightIcon } from "../icons";

const ROW = "flex min-h-14 w-full items-center justify-between gap-3 border-t border-separator px-4 py-2";

/** A row of the plan's list that opens the field below itself. Opening is a link (`?promo`), like in SignInSettings. */
export function PromoCode({ result }: { result?: RedeemResult }) {
  const t = useMessages().plans.promo;
  const [searchParams] = useSearchParams();
  if (!searchParams.has("promo")) {
    return (
      <Link to="?promo=1" replace preventScrollReset className={`${ROW} transition-colors hover:bg-default focus-visible:bg-default`}>
        {t.title}
        <ChevronRightIcon className="size-4 shrink-0 text-muted" />
      </Link>
    );
  }
  return (
    <>
      <div className={`${ROW} font-bold`}>{t.title}</div>
      <Form method="post" className="animate-fade-in grid gap-4 border-t border-separator px-4 pt-3 pb-5" noValidate>
        <input type="hidden" name="intent" value="redeem-code" />
        <TextField name="code" label={t.label} required autoComplete="off" maxLength={40} error={result && result !== "done" ? t.errors[result] : null} />
        <div className="flex items-center gap-2">
          <div className="flex-1">
            <SubmitButton>{t.submit}</SubmitButton>
          </div>
          <Link to="?" replace preventScrollReset className="rounded-field px-4 py-3 font-semibold transition-colors hover:bg-default">
            {t.cancel}
          </Link>
        </div>
      </Form>
    </>
  );
}
