import type { Locale } from "../../i18n/messages";
import { TRIAL_DAYS } from "../../models/plan";
import { blocksAnother } from "../../models/subscription";
import type { CurrentUser } from "../auth/current-user";
import type { PaymentGateway, PaymentMessage } from "./payment-gateway";
import type { PaymentLog } from "./payment-log";
import type { SubscriptionRepository } from "./subscription-repository";

export interface Visitor {
  locale: Locale;
  timeZone: string;
  /** Address of the site the person is on. */
  origin: string;
}

/** Where people come back from Stripe's pages: it reads the subscription again, then shows the account. */
export const RETURN_PATH = "/plans/done";

/**
 * Subscribing, managing and staying in step with Stripe. Stripe decides what someone has; our table is a copy, and
 * `sync` is the only thing that writes it. It always reads the present state, so messages that arrive twice, late or
 * in the wrong order do no harm. What happened, message by message, goes into the register (PaymentLog).
 */
export class Billing {
  private static readonly OVERDUE_PER_RUN = 20;
  /** After the end of a period Stripe closes the invoice within hours. */
  private static readonly OVERDUE_AFTER_MS = 6 * 60 * 60 * 1000;

  constructor(
    private readonly gateway: PaymentGateway,
    private readonly subscriptions: SubscriptionRepository,
    private readonly log: PaymentLog,
  ) {}

  /** The address where the person starts Pro; whoever has it already goes to manage it. */
  async subscribe(user: CurrentUser, { locale, timeZone, origin }: Visitor): Promise<string> {
    const known = await this.subscriptions.of(user.id);
    const customerId = known?.customerId ?? (await this.gateway.createCustomer(user.id, user.email));
    await this.subscriptions.start(user.id, customerId, locale, timeZone);
    await this.sync(customerId);
    const current = await this.subscriptions.of(user.id);
    if (current && blocksAnother(current.status)) return this.gateway.portal(customerId, locale, origin + RETURN_PATH);
    return this.gateway.checkout({
      customerId,
      locale,
      trialDays: current?.trialUsed ? 0 : TRIAL_DAYS,
      successUrl: `${origin}${RETURN_PATH}?started=1`,
      cancelUrl: `${origin}/plans`,
    });
  }

  /** The address where the person changes card, sees the invoices or cancels; null for who never subscribed. */
  async manage(user: CurrentUser, { locale, origin }: Visitor): Promise<string | null> {
    const known = await this.subscriptions.of(user.id);
    return known && this.gateway.portal(known.customerId, locale, origin + RETURN_PATH);
  }

  /** Back from Stripe's pages. */
  async refresh(user: CurrentUser): Promise<void> {
    const known = await this.subscriptions.of(user.id);
    if (known) await this.sync(known.customerId);
  }

  /** A message from Stripe. False when it was not signed by Stripe. */
  async receive(body: string, signature: string): Promise<boolean> {
    let message: PaymentMessage;
    try {
      message = await this.gateway.readMessage(body, signature);
    } catch (error) {
      console.warn("Refused a message to the Stripe address:", error instanceof Error ? error.message : error);
      return false;
    }
    if (message.fact) await this.log.add(message.fact);
    if (message.changedCustomerId) await this.sync(message.changedCustomerId);
    return true;
  }

  /** Every hour: a message that never arrived must not leave someone with Pro, or without it. */
  async refreshOverdue(now: Date): Promise<void> {
    const customers = await this.subscriptions.overdue(new Date(now.getTime() - Billing.OVERDUE_AFTER_MS), Billing.OVERDUE_PER_RUN);
    for (const customerId of customers) await this.sync(customerId);
  }

  private async sync(customerId: string): Promise<void> {
    const facts = await this.gateway.subscriptionOf(customerId);
    if (facts) await this.subscriptions.update(customerId, facts);
  }
}
