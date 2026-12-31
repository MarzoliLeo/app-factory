import { useState } from "react";
import { Link } from "react-router";

import { useMessages } from "../../hooks/use-messages";
import type { Plan } from "../../models/plan";
import { CheckField } from "../forms/check-field";

export type Featuring = { plan: Plan; left: number };
type Props = Featuring & {
  /** Ticked before, in the draft. */
  chosen: boolean;
  /** The event is marked for adults: those are never featured. */
  adultsOnly: boolean;
};

/**
 * In the form of a new event, a box to tick like the others: put it on top of the searches as soon as it is online. Without
 * Pro it can be ticked too, and then says what it takes; the server looks at the plan only when the event is sent.
 */
export function FeatureOffer({ plan, left, chosen, adultsOnly }: Props) {
  const t = useMessages().plans.featured;
  const [ticked, setTicked] = useState(chosen);
  const free = plan === "free";
  const refusal = adultsOnly ? t.notForAdults : free || left > 0 ? null : plan === "trial" ? t.noneLeftTrial : t.noneLeft;
  return (
    <section aria-label={t.offer} className="gold-frame gold-tint grid grid-cols-[minmax(0,1fr)_auto] items-start gap-3 rounded-card p-4">
      <CheckField name="feature" defaultSelected={chosen} onChange={setTicked} isDisabled={refusal !== null} hint={refusal ?? (free ? t.offerPro : t.offerBody(left))}>
        <span className="text-base leading-snug font-bold">{t.offer}</span>
      </CheckField>
      <span aria-hidden="true" className="gold-star gold-star-twinkle size-7" />
      {free && ticked && !refusal && (
        <p role="status" className="animate-fade-in col-span-full text-sm leading-snug">
          {t.offerNeedsPro}{" "}
          {/* In a new tab: what is written in the form stays. */}
          <Link to="/plans" target="_blank" className="font-semibold underline underline-offset-3">
            {t.withPro}
          </Link>
        </p>
      )}
    </section>
  );
}
