import { addDays } from "../../models/day-range";
import type { CheckoutRequest, PaymentGateway, PaymentMessage, SubscriptionFacts } from "./payment-gateway";

/** Lives as long as the test server. */
const subscriptions = new Map<string, SubscriptionFacts>();

/** For the tests, and for `pnpm try-out` without a Stripe key: "pays" at once, without Stripe. Its portal cancels the subscription at the end of the period. */
export class SimulatedGateway implements PaymentGateway {
  async createCustomer(userId: string): Promise<string> {
    return `simulated-${userId}`;
  }

  async subscriptionOf(customerId: string): Promise<SubscriptionFacts | null> {
    return subscriptions.get(customerId) ?? null;
  }

  async checkout({ customerId, trialDays, successUrl }: CheckoutRequest): Promise<string> {
    const day = addDays(new Date().toISOString().slice(0, 10), trialDays || 30);
    subscriptions.set(customerId, { status: trialDays > 0 ? "trialing" : "active", periodEndsAt: new Date(`${day}T12:00:00Z`), endsAt: null, trialUsed: true });
    return successUrl;
  }

  async portal(customerId: string, _locale: string, returnUrl: string): Promise<string> {
    const current = subscriptions.get(customerId);
    if (current) subscriptions.set(customerId, { ...current, endsAt: current.periodEndsAt });
    return returnUrl;
  }

  async readMessage(): Promise<PaymentMessage> {
    return { changedCustomerId: null, fact: null };
  }
}
