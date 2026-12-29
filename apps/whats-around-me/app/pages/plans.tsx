import { buttonVariants } from "@heroui/react";
import { Form, redirect } from "react-router";

import type { Route } from "./+types/plans";
import { cloudflareContext } from "../../server/cloudflare-context";
import { goldButton } from "../components/plans/gold";
import { GoldLink } from "../components/plans/gold-link";
import { PlanCard } from "../components/plans/plan-card";
import { ButtonLink } from "../components/ui/button-link";
import { useLocale, useMessages } from "../hooks/use-messages";
import { usePageLoading } from "../hooks/use-page-loading";
import { formatDay } from "../i18n/format";
import { localeFromRequest } from "../i18n/locale-cookie";
import { addDays } from "../models/day-range";
import { TRIAL_DAYS } from "../models/plan";
import { planOf } from "../models/subscription";
import { dayIn } from "../models/time-zone";
import { getCurrentUser, requireUserOrRefuse } from "../services/auth/current-user";
import { acceptsPayments, createAuthService, createBilling, createSubscriptionRepository } from "../services/container";
import { visitorTimeZone } from "../services/visitor-time-zone";

const BUSINESS_EMAIL = "whatsaroundme.app@gmail.com";

export async function loader({ request, context }: Route.LoaderArgs) {
  const cloudflare = context.get(cloudflareContext);
  const user = await getCurrentUser(createAuthService(cloudflare.env, request), request);
  const subscription = user && (await createSubscriptionRepository(cloudflare.env).of(user.id));
  return {
    plan: user ? planOf(subscription) : ("anonymous" as const),
    trial: !subscription?.trialUsed,
    firstPayment: addDays(dayIn(new Date(), visitorTimeZone(cloudflare, request)), TRIAL_DAYS),
    open: acceptsPayments(cloudflare.env),
  };
}

/** To Stripe's pages: to subscribe, or to manage the subscription. The price is never read from the form. */
export async function action({ request, context }: Route.ActionArgs) {
  const cloudflare = context.get(cloudflareContext);
  const user = await requireUserOrRefuse(createAuthService(cloudflare.env, request), request);
  const billing = await createBilling(cloudflare.env);
  if (!billing) return redirect("/plans");
  const visitor = { locale: await localeFromRequest(request), timeZone: visitorTimeZone(cloudflare, request), origin: new URL(request.url).origin };
  const intent = (await request.formData()).get("intent");
  const address = intent === "manage" ? await billing.manage(user, visitor) : await billing.subscribe(user, visitor);
  return redirect(address ?? "/plans");
}

export default function PlansPage({ loaderData: { plan, trial, firstPayment, open } }: Route.ComponentProps) {
  const t = useMessages().plans;
  const locale = useLocale();
  const pro = plan === "pro" || plan === "trial";
  return (
    <section className="animate-fade-in grid gap-6">
      <header className="grid gap-1">
        <h1 className="text-[1.625rem] leading-tight font-extrabold tracking-tight md:text-[2rem]">{t.title}</h1>
        <p className="text-muted">{t.intro}</p>
      </header>
      <div className="grid gap-5 lg:grid-cols-3">
        <PlanCard {...t.free}>
          {plan === "anonymous" && (
            <ButtonLink to="/sign-up" variant="secondary" size="lg" fullWidth>
              {t.free.start}
            </ButtonLink>
          )}
          {plan === "free" && <Current />}
        </PlanCard>
        <PlanCard {...t.pro} per={t.pro.perMonth} note={trial ? t.pro.noteTrial : t.pro.note} golden>
          {pro ? (
            <Current />
          ) : !open ? (
            <p className="py-3 font-semibold">{t.pro.notYet}</p>
          ) : (
            <>
              {plan === "anonymous" ? <GoldLink to="/sign-up">{t.pro.startTrial}</GoldLink> : <Subscribe label={trial ? t.pro.startTrial : t.pro.start} />}
              <p>{trial ? t.pro.termsTrial(formatDay(firstPayment, locale)) : t.pro.terms}</p>
              <p>{t.pro.seller}</p>
            </>
          )}
        </PlanCard>
        <PlanCard {...t.business}>
          <a href={`mailto:${BUSINESS_EMAIL}?subject=Business`} className={buttonVariants({ variant: "secondary", size: "lg", fullWidth: true })}>
            {t.business.write}
          </a>
        </PlanCard>
      </div>
    </section>
  );
}

function Current() {
  const t = useMessages().plans;
  return (
    <ButtonLink to="/account" variant="secondary" size="lg" fullWidth>
      {t.yours}
    </ButtonLink>
  );
}

function Subscribe({ label }: { label: string }) {
  const leaving = usePageLoading() !== null;
  return (
    <Form method="post">
      <button type="submit" name="intent" value="subscribe" disabled={leaving} className={goldButton}>
        {label}
      </button>
    </Form>
  );
}
