import Stripe from "stripe";

import type { Locale } from "../../i18n/messages";
import { hasAccess, type SubscriptionStatus } from "../../models/subscription";
import type { CheckoutRequest, PaymentGateway, SubscriptionFacts } from "./payment-gateway";

/** The name of the price in Stripe, given by scripts/stripe-setup.mjs. */
const PRICE_LOOKUP_KEY = "pro-monthly-chf";

/** Payments with Stripe (https://docs.stripe.com). The test keys of a Sandbox and the real ones work the same way. */
export class StripeGateway implements PaymentGateway {
  private readonly stripe: Stripe;

  constructor(
    secretKey: string,
    /** Proves that a message really comes from Stripe. */
    private readonly webhookSecret: string | undefined,
  ) {
    // Workers have no Node sockets: the library uses fetch.
    this.stripe = new Stripe(secretKey, { httpClient: Stripe.createFetchHttpClient(), maxNetworkRetries: 2, timeout: 15_000 });
  }

  async createCustomer(userId: string, email: string): Promise<string> {
    // The key makes two quick clicks create one customer.
    const customer = await this.stripe.customers.create({ email, metadata: { userId } }, { idempotencyKey: `customer-${userId}` });
    return customer.id;
  }

  async subscriptionOf(customerId: string): Promise<SubscriptionFacts | null> {
    const { data } = await this.stripe.subscriptions.list({ customer: customerId, status: "all", limit: 20 });
    const facts = data.map(toFacts);
    // Newest first: the one that gives access counts, otherwise the last one.
    const current = facts.find(({ status }) => hasAccess(status)) ?? facts[0];
    return current ? { ...current, trialUsed: facts.some(({ trialUsed }) => trialUsed) } : null;
  }

  async checkout({ customerId, locale, trialDays, successUrl, cancelUrl }: CheckoutRequest): Promise<string> {
    // A page left open earlier could still be paid, next to the new one.
    const open = await this.stripe.checkout.sessions.list({ customer: customerId, status: "open", limit: 10 });
    await Promise.all(open.data.map(({ id }) => this.stripe.checkout.sessions.expire(id)));
    const session = await this.stripe.checkout.sessions.create({
      mode: "subscription",
      customer: customerId,
      line_items: [{ price: await this.priceId(), quantity: 1 }],
      subscription_data: trialDays > 0 ? { trial_period_days: trialDays } : undefined,
      payment_method_collection: "always",
      // Stripe sells for us (Managed Payments): it works out, declares and pays the VAT, writes the invoice and answers
      // disputes. It therefore decides on addresses, taxes and currency: options about those are refused.
      managed_payments: { enabled: true },
      locale,
      success_url: successUrl,
      cancel_url: cancelUrl,
    });
    return required(session.url, "Stripe gave no address for the payment page");
  }

  async portal(customerId: string, locale: Locale, returnUrl: string): Promise<string> {
    return (await this.stripe.billingPortal.sessions.create({ customer: customerId, locale, return_url: returnUrl })).url;
  }

  async customerOfMessage(body: string, signature: string): Promise<string | null> {
    const secret = required(this.webhookSecret, "STRIPE_WEBHOOK_SECRET is missing");
    const event = await this.stripe.webhooks.constructEventAsync(body, signature, secret, undefined, Stripe.createSubtleCryptoProvider());
    if (!event.type.startsWith("customer.subscription.")) return null;
    const { customer } = event.data.object as Stripe.Subscription;
    return typeof customer === "string" ? customer : customer.id;
  }

  private async priceId(): Promise<string> {
    const { data } = await this.stripe.prices.list({ lookup_keys: [PRICE_LOOKUP_KEY], active: true, limit: 1 });
    return required(data[0]?.id, `No price "${PRICE_LOOKUP_KEY}" in Stripe: run scripts/stripe-setup.mjs`);
  }
}

function toFacts(subscription: Stripe.Subscription): SubscriptionFacts {
  const periodEnd = subscription.items.data[0]?.current_period_end;
  const periodEndsAt = periodEnd ? new Date(periodEnd * 1000) : null;
  // Stripe writes a cancellation in one of two ways, depending on where it was asked.
  const endsAt = subscription.cancel_at ? new Date(subscription.cancel_at * 1000) : subscription.cancel_at_period_end ? periodEndsAt : null;
  return { status: subscription.status as SubscriptionStatus, periodEndsAt, endsAt, trialUsed: subscription.trial_start !== null };
}

function required<T>(value: T | null | undefined, problem: string): T {
  if (!value) throw new Error(problem);
  return value;
}
