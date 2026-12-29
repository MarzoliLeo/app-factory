import { buttonVariants } from "@heroui/react";
import { useState } from "react";
import { data, Form, redirect, useActionData } from "react-router";

import type { Route } from "./+types/plans";
import { cloudflareContext } from "../../server/cloudflare-context";
import { CheckField } from "../components/forms/check-field";
import { LegalSentence } from "../components/legal/legal-links";
import { goldButton } from "../components/plans/gold";
import { GoldLink } from "../components/plans/gold-link";
import { PlanCard } from "../components/plans/plan-card";
import { ButtonLink } from "../components/ui/button-link";
import { useLocale, useMessages } from "../hooks/use-messages";
import { usePageLoading } from "../hooks/use-page-loading";
import { formatDay } from "../i18n/format";
import { localeFromRequest } from "../i18n/locale-cookie";
import { addDays } from "../models/day-range";
import { CONTACT_EMAIL } from "../models/legal";
import { TRIAL_DAYS } from "../models/plan";
import { dayIn } from "../models/time-zone";
import { getCurrentUser, requireUserOrRefuse } from "../services/auth/current-user";
import { createAuthService, createBilling, createLegalAcceptances, createPlanRepository, createSubscriptionRepository, paymentsMode } from "../services/container";
import { visitorTimeZone } from "../services/visitor-time-zone";

export async function loader({ request, context }: Route.LoaderArgs) {
  const cloudflare = context.get(cloudflareContext);
  const user = await getCurrentUser(createAuthService(cloudflare.env, request), request);
  const [plan, subscription] = user ? await Promise.all([createPlanRepository(cloudflare.env).of(user.id), createSubscriptionRepository(cloudflare.env).of(user.id)]) : ["anonymous" as const, null];
  return {
    plan,
    trial: !subscription?.trialUsed,
    firstPayment: addDays(dayIn(new Date(), visitorTimeZone(cloudflare, request)), TRIAL_DAYS),
    payments: paymentsMode(cloudflare.env),
  };
}

/**
 * To Stripe's pages: to subscribe, or to manage the subscription. Subscribing needs the terms accepted, and the acceptance
 * is written down first. The price is never read from the form.
 */
export async function action({ request, context }: Route.ActionArgs) {
  const cloudflare = context.get(cloudflareContext);
  const user = await requireUserOrRefuse(createAuthService(cloudflare.env, request), request);
  const billing = await createBilling(cloudflare.env);
  if (!billing) return redirect("/plans");
  const visitor = { locale: await localeFromRequest(request), timeZone: visitorTimeZone(cloudflare, request), origin: new URL(request.url).origin };
  const form = await request.formData();
  if (form.get("intent") === "manage") return redirect((await billing.manage(user, visitor)) ?? "/plans");
  if (form.get("legal") !== "on") return data({ legalMissing: true }, { status: 400 });
  await createLegalAcceptances(cloudflare.env).record(user.id, visitor.locale, new Date());
  return redirect((await billing.subscribe(user, visitor)) ?? "/plans");
}

export default function PlansPage({ loaderData: { plan, trial, firstPayment, payments } }: Route.ComponentProps) {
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
          ) : payments === "off" ? (
            <p className="py-3 font-semibold">{t.pro.notYet}</p>
          ) : (
            <>
              {plan === "anonymous" ? <GoldLink to="/sign-up">{t.pro.startTrial}</GoldLink> : <Subscribe label={trial ? t.pro.startTrial : t.pro.start} />}
              <p>{trial ? t.pro.termsTrial(formatDay(firstPayment, locale)) : t.pro.terms}</p>
              <p>{t.pro.seller}</p>
              {payments === "test" && <p className="font-semibold">{t.pro.testing}</p>}
            </>
          )}
        </PlanCard>
        <PlanCard {...t.business}>
          <a href={`mailto:${CONTACT_EMAIL}?subject=Business`} className={buttonVariants({ variant: "secondary", size: "lg", fullWidth: true })}>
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
  const { legal } = useMessages();
  const leaving = usePageLoading() !== null;
  const refused = useActionData<typeof action>()?.legalMissing;
  const [answered, setAnswered] = useState(false);
  return (
    <Form method="post" className="grid gap-3 text-left" noValidate onSubmit={() => setAnswered(false)}>
      <CheckField name="legal" error={refused && !answered ? legal.acceptMissing : null} onChange={() => setAnswered(true)}>
        <LegalSentence parts={legal.accept} />
      </CheckField>
      <button type="submit" name="intent" value="subscribe" disabled={leaving} className={goldButton}>
        {label}
      </button>
    </Form>
  );
}
