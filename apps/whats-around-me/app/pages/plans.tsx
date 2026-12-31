import { buttonVariants } from "@heroui/react";
import { Form, redirect } from "react-router";

import type { Route } from "./+types/plans";
import { cloudflareContext } from "../../server/cloudflare-context";
import { LegalSentence } from "../components/legal/legal-links";
import { goldButton } from "../components/plans/gold";
import { GoldLink, PRO_FROM_SIGN_UP } from "../components/plans/gold-link";
import { PlanCard } from "../components/plans/plan-card";
import { ButtonLink } from "../components/ui/button-link";
import { useMessages } from "../hooks/use-messages";
import { usePageLoading } from "../hooks/use-page-loading";
import { localeFromRequest } from "../i18n/locale-cookie";
import { CONTACT_EMAIL } from "../models/legal";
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
    payments: paymentsMode(cloudflare.env),
  };
}

/**
 * To Stripe's pages: to subscribe, or to manage the subscription. Pressing the button accepts the terms and asks for Pro at
 * once, as the page says under it, and that is written down first. The price is never read from the form.
 */
export async function action({ request, context }: Route.ActionArgs) {
  const cloudflare = context.get(cloudflareContext);
  const user = await requireUserOrRefuse(createAuthService(cloudflare.env, request), request);
  const billing = await createBilling(cloudflare.env);
  if (!billing) return redirect("/plans");
  const visitor = { locale: await localeFromRequest(request), timeZone: visitorTimeZone(cloudflare, request), origin: new URL(request.url).origin };
  const form = await request.formData();
  if (form.get("intent") === "manage") return redirect((await billing.manage(user, visitor)) ?? "/plans");
  await createLegalAcceptances(cloudflare.env).record(user.id, visitor.locale, new Date());
  return redirect((await billing.subscribe(user, visitor)) ?? "/plans");
}

export default function PlansPage({ loaderData: { plan, trial, payments } }: Route.ComponentProps) {
  const { plans: t, legal } = useMessages();
  const pro = plan === "pro" || plan === "trial";
  return (
    <section className="animate-fade-in grid gap-6">
      <header className="grid gap-1">
        <h1 className="text-[1.625rem] leading-tight font-extrabold tracking-tight md:text-[2rem]">{t.title}</h1>
        <p className="text-muted">{t.intro}</p>
      </header>
      <div className="grid gap-5 pt-3 lg:grid-cols-3">
        <PlanCard {...t.free}>
          {plan === "anonymous" && (
            <ButtonLink to="/sign-up" size="lg" fullWidth>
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
              {plan === "anonymous" ? <GoldLink to={PRO_FROM_SIGN_UP}>{t.pro.startTrial}</GoldLink> : <Subscribe label={trial ? t.pro.startTrial : t.pro.start} />}
              <p>{trial ? t.pro.termsTrial : t.pro.terms}</p>
              {plan !== "anonymous" && (
                <p>
                  <LegalSentence parts={legal.accept} />
                </p>
              )}
              {payments === "test" && <p className="font-semibold">{t.pro.testing}</p>}
            </>
          )}
        </PlanCard>
        <PlanCard {...t.business}>
          <a href={`mailto:${CONTACT_EMAIL}?subject=Business`} className={buttonVariants({ variant: "primary", size: "lg", fullWidth: true })}>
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
    <ButtonLink to="/account" size="lg" fullWidth>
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
