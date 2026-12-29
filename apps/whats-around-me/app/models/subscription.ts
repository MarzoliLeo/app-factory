import type { Plan } from "./plan";

/** Stripe's own words for where a subscription stands. */
export type SubscriptionStatus = "incomplete" | "incomplete_expired" | "trialing" | "active" | "past_due" | "canceled" | "unpaid" | "paused";

/** Our copy of what Stripe says about someone. */
export interface Subscription {
  /** Null when they opened the payment page and never finished. */
  status: SubscriptionStatus | null;
  /** When the paid period (or the trial) ends, and the next payment is taken. */
  periodEndsAt: Date | null;
  /** Set when it was cancelled: Pro until then, and no more payments. */
  endsAt: Date | null;
  /** The free trial is one per person. */
  trialUsed: boolean;
}

/** past_due: a payment failed and Stripe tries again for some days. Pro stays meanwhile. */
const WITH_ACCESS: readonly (SubscriptionStatus | null)[] = ["trialing", "active", "past_due"];
/** Not Pro, but not over either: there is something to pay or to finish before starting another one. */
const TO_SETTLE: readonly (SubscriptionStatus | null)[] = ["unpaid", "paused"];

export function hasAccess(status: SubscriptionStatus | null): boolean {
  return WITH_ACCESS.includes(status);
}

/** A second subscription would be paid twice: with one of these, the person goes to manage the one they have. */
export function blocksAnother(status: SubscriptionStatus | null): boolean {
  return hasAccess(status) || TO_SETTLE.includes(status);
}

export function planOf(subscription: Pick<Subscription, "status"> | null): Plan {
  if (!subscription || !hasAccess(subscription.status)) return "free";
  return subscription.status === "trialing" ? "trial" : "pro";
}
