import type { Locale } from "../../i18n/messages";
import type { Subscription } from "../../models/subscription";

/** What the payment service says about someone's subscription now. */
export type SubscriptionFacts = Pick<Subscription, "periodEndsAt" | "endsAt" | "trialUsed"> & {
  status: NonNullable<Subscription["status"]>;
};

export interface CheckoutRequest {
  customerId: string;
  locale: Locale;
  /** 0 = pays at once. */
  trialDays: number;
  successUrl: string;
  cancelUrl: string;
}

/** The service that takes the payments. The app never sees a card: people pay and change card on the service's pages. */
export interface PaymentGateway {
  /** The same person always gets the same customer. */
  createCustomer(userId: string, email: string): Promise<string>;
  /** The subscription that counts, or null when there never was one. */
  subscriptionOf(customerId: string): Promise<SubscriptionFacts | null>;
  /** The address of the page where the person pays. */
  checkout(request: CheckoutRequest): Promise<string>;
  /** The address of the page to change card or billing details, see the invoices and cancel. */
  portal(customerId: string, locale: Locale, returnUrl: string): Promise<string>;
  /** Whose subscription changed, from a signed message of the service; null for messages that do not matter. Throws when the signature is wrong. */
  customerOfMessage(body: string, signature: string): Promise<string | null>;
}
