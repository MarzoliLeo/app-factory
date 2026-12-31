import { Link } from "react-router";

import { useMessages } from "../../hooks/use-messages";
import type { Plan } from "../../models/plan";
import { CheckField } from "../forms/check-field";

export type Featuring = { plan: Plan; left: number };

/** In the form of a new event: put it on top of the searches as soon as it is online, or how to get there. */
export function FeatureOffer({ plan, left, chosen }: Featuring & { chosen: boolean }) {
  const t = useMessages().plans.featured;
  const available = plan !== "free" && left > 0;
  return (
    <section aria-label={t.offer} className="gold-frame gold-tint grid grid-cols-[auto_minmax(0,1fr)] items-start gap-3 rounded-card p-4">
      <span aria-hidden="true" className="gold-star gold-star-twinkle size-7" />
      {available ? (
        <CheckField name="feature" defaultSelected={chosen} hint={`${t.offerBody(left)} ${t.notForAdults}`}>
          <span className="text-base leading-snug font-bold">{t.offer}</span>
        </CheckField>
      ) : (
        <div className="grid gap-0.5 text-sm leading-snug">
          <p className="text-base leading-snug font-bold">{t.offer}</p>
          <p className="text-muted">{plan === "free" ? t.offerPro : plan === "trial" ? t.noneLeftTrial : t.noneLeft}</p>
          {/* In a new tab: what is written in the form stays. */}
          {plan === "free" && (
            <Link to="/plans" target="_blank" className="mt-1 justify-self-start font-semibold underline underline-offset-3">
              {t.withPro}
            </Link>
          )}
        </div>
      )}
    </section>
  );
}
