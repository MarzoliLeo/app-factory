/** What can happen to someone's money or subscription, as the register keeps it (table "payment_record"). */
export type PaymentKind =
  | "trial_started"
  | "subscription_started"
  | "paid"
  | "payment_failed"
  | "refunded"
  | "refund_failed"
  | "disputed"
  | "cancellation_asked"
  | "cancellation_withdrawn"
  | "subscription_ended";

/** One line of the register. Never a name, an email or a card: those stay in Stripe, found again with the reference. */
export interface PaymentFact {
  /** Stripe's own id of the message ("evt_…"): the same message, sent twice, makes one line. */
  id: string;
  kind: PaymentKind;
  happenedAt: Date;
  /** Null when Stripe does not say whose payment it was: the reference does. */
  customerId: string | null;
  /** Number of the receipt, or Stripe's id of the subscription, refund or dispute. */
  reference: string;
  /** In cents, only when money is involved. */
  amount: number | null;
  currency: string | null;
  /** False for the pretend payments of a Sandbox. */
  live: boolean;
}
