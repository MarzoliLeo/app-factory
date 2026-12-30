import type Stripe from "stripe";

import type { PaymentFact } from "../../models/payment-record";
import type { PaymentMessage } from "./payment-gateway";

type Happening = Pick<PaymentFact, "kind" | "reference"> & { customer: { id: string } | string | null; amount?: number; currency?: string };

/** What a message of Stripe means for us. The messages to ask for are in scripts/stripe-setup.mjs. */
export function readStripeMessage(event: Stripe.Event): PaymentMessage {
  const happening = happeningOf(event);
  return {
    changedCustomerId: event.type.startsWith("customer.subscription.") ? idOf((event.data.object as Stripe.Subscription).customer) : null,
    fact: happening && {
      id: event.id,
      kind: happening.kind,
      happenedAt: new Date(event.created * 1000),
      customerId: idOf(happening.customer),
      reference: happening.reference,
      amount: happening.amount ?? null,
      currency: happening.currency ?? null,
      live: event.livemode,
    },
  };
}

function happeningOf(event: Stripe.Event): Happening | null {
  switch (event.type) {
    case "customer.subscription.created": {
      const { id, customer, status } = event.data.object;
      return { kind: status === "trialing" ? "trial_started" : "subscription_started", reference: id, customer };
    }
    case "customer.subscription.updated":
      return cancellationOf(event.data.object, event.data.previous_attributes);
    case "customer.subscription.deleted":
      return { kind: "subscription_ended", reference: event.data.object.id, customer: event.data.object.customer };
    case "invoice.paid": {
      const invoice = event.data.object;
      // The receipt of the free trial is for 0: "trial_started" says it already.
      return invoice.amount_paid > 0 ? { ...invoiceFacts(invoice), kind: "paid", amount: invoice.amount_paid } : null;
    }
    case "invoice.payment_failed":
      return { ...invoiceFacts(event.data.object), kind: "payment_failed", amount: event.data.object.amount_due };
    case "refund.created":
    case "refund.failed": {
      const { id, customer, amount, currency } = event.data.object;
      return { kind: event.type === "refund.created" ? "refunded" : "refund_failed", reference: id, customer, amount, currency };
    }
    case "charge.dispute.created": {
      const { id, amount, currency } = event.data.object;
      return { kind: "disputed", reference: id, customer: null, amount, currency };
    }
    default:
      return null;
  }
}

/** Stripe writes a cancellation in one of two ways, depending on where it was asked. Other changes are not for the register. */
function cancellationOf(now: Stripe.Subscription, before: Partial<Stripe.Subscription> | undefined): Happening | null {
  if (!before || !("cancel_at" in before || "cancel_at_period_end" in before)) return null;
  const isLeaving = isCancelled(now);
  if (isLeaving === isCancelled({ ...now, ...before })) return null;
  return { kind: isLeaving ? "cancellation_asked" : "cancellation_withdrawn", reference: now.id, customer: now.customer };
}

function isCancelled({ cancel_at, cancel_at_period_end }: Pick<Stripe.Subscription, "cancel_at" | "cancel_at_period_end">): boolean {
  return cancel_at !== null || cancel_at_period_end;
}

function invoiceFacts({ id, number, customer, currency }: Stripe.Invoice) {
  return { reference: number ?? id ?? "", customer, currency };
}

function idOf(customer: Happening["customer"]): string | null {
  return typeof customer === "string" ? customer : (customer?.id ?? null);
}
