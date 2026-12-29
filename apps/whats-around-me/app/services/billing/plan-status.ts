import type { Plan } from "../../models/plan";
import { planOf, type Subscription } from "../../models/subscription";
import { dayIn } from "../../models/time-zone";

/** What the account page says about someone's plan. Days are the person's own. */
export interface PlanStatus {
  plan: Plan;
  /** They have been to Stripe's pages: card and invoices can be seen there. */
  manageable: boolean;
  problem: "paymentFailed" | "toSettle" | null;
  /** The last day of a cancelled subscription. */
  endsOn: string | null;
  /** When the next payment is taken. */
  periodEndsOn: string | null;
}

export function planStatusOf(subscription: Subscription | null, timeZone: string): PlanStatus {
  const { status = null, endsAt = null, periodEndsAt = null } = subscription ?? {};
  return {
    plan: planOf(subscription),
    manageable: status !== null,
    problem: status === "past_due" ? "paymentFailed" : status === "unpaid" || status === "paused" ? "toSettle" : null,
    endsOn: endsAt && dayIn(endsAt, timeZone),
    periodEndsOn: periodEndsAt && dayIn(periodEndsAt, timeZone),
  };
}
