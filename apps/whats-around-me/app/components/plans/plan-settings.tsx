import { Form, Link } from "react-router";

import { useLocale, useMessages } from "../../hooks/use-messages";
import { formatDay } from "../../i18n/format";
import type { Messages } from "../../i18n/messages";
import type { Locale } from "../../i18n/messages";
import type { PlanStatus } from "../../services/billing/plan-status";
import type { RedeemResult } from "../../models/promotion";
import { ChevronRightIcon } from "../icons";
import { PromoCode } from "./promo-code";

const ROW = "flex min-h-14 w-full items-center justify-between gap-3 px-4 py-2 text-left";
const ACTION_ROW = `${ROW} cursor-pointer border-t border-separator transition-colors hover:bg-default focus-visible:bg-default`;

/** The plan on the account page: which one, until when, and the way to change it. Drawn like SignInSettings. */
export function PlanSettings({ status, promo }: { status: PlanStatus; promo?: RedeemResult }) {
  const t = useMessages();
  const locale = useLocale();
  const text = t.plans.account;
  const line = situation(status, t, locale);
  const golden = status.plan === "trial" || status.plan === "pro";
  return (
    <section aria-labelledby="plan-settings" className="grid gap-2">
      <h2 id="plan-settings" className="ps-0.5 text-sm font-bold text-muted">
        {text.group}
      </h2>
      <div className="overflow-hidden rounded-card border border-border">
        <div className={ROW}>
          <span className="grid gap-0.5">
            <span className="font-semibold">{golden ? t.plans.pro.name : t.plans.free.name}</span>
            {line && <span className={`text-sm ${status.problem ? "font-semibold text-danger" : "text-muted"}`}>{line}</span>}
          </span>
        </div>
        {status.manageable && (
          <Form method="post" action="/plans">
            <button type="submit" name="intent" value="manage" className={ACTION_ROW}>
              <span className="grid gap-0.5">
                {text.manage}
                <span className="text-sm text-muted">{text.manageHint}</span>
              </span>
              <ChevronRightIcon className="size-4 shrink-0 text-muted" />
            </button>
          </Form>
        )}
        {!golden && (
          <Link to="/plans" className={ACTION_ROW}>
            {text.compare}
            <ChevronRightIcon className="size-4 shrink-0 text-muted" />
          </Link>
        )}
        {!golden && <PromoCode result={promo} />}
      </div>
    </section>
  );
}

function situation({ plan, problem, endsOn, periodEndsOn, promoEndsOn }: PlanStatus, t: Messages, locale: Locale): string | null {
  const text = t.plans.account;
  if (promoEndsOn) return text.promoUntil(formatDay(promoEndsOn, locale));
  if (problem) return problem === "paymentFailed" ? text.paymentFailed : text.toSettle;
  if (plan !== "trial" && plan !== "pro") return null;
  if (endsOn) return text.ends(formatDay(endsOn, locale));
  if (!periodEndsOn) return null;
  return plan === "trial" ? text.trialUntil(formatDay(periodEndsOn, locale)) : text.renews(formatDay(periodEndsOn, locale));
}
