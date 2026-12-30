import type { Locale } from "../../i18n/messages";
import type { PaymentFact } from "../../models/payment-record";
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

/** What a message of the service says; both null when it does not matter to us. */
export interface PaymentMessage {
  /** Whose subscription changed. */
  changedCustomerId: string | null;
  /** The line for the register. */
  fact: PaymentFact | null;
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
  /** Reads a signed message of the service. Throws when the signature is wrong. */
  readMessage(body: string, signature: string): Promise<PaymentMessage>;
}
