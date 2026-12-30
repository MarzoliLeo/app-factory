import Stripe from "stripe";
import { afterEach, describe, expect, it, vi } from "vitest";

import { StripeGateway } from "../../app/services/billing/stripe-gateway";
import { readStripeMessage } from "../../app/services/billing/stripe-messages";

// The signature is checked by Stripe's own library, without contacting Stripe.
describe("a message from Stripe", () => {
  const secret = "whsec_test";
  const gateway = new StripeGateway("sk_test_unit", secret);
  const message = (type: string) => JSON.stringify({ id: "evt_1", object: "event", type, data: { object: { customer: "cus_anna" } } });
  const sign = (payload: string, key = secret, timestamp?: number) => new Stripe("sk_test_unit").webhooks.generateTestHeaderStringAsync({ payload, secret: key, timestamp });

  it("is accepted when signed, and says whose subscription changed", async () => {
    const body = message("customer.subscription.updated");
    expect(await gateway.readMessage(body, await sign(body))).toMatchObject({ changedCustomerId: "cus_anna" });
    const other = message("customer.updated");
    expect(await gateway.readMessage(other, await sign(other))).toEqual({ changedCustomerId: null, fact: null });
  });

  it("is refused when changed, signed by someone else, or old", async () => {
    const body = message("customer.subscription.updated");
    await expect(gateway.readMessage(body.replace("anna", "bruno"), await sign(body))).rejects.toThrow();
    await expect(gateway.readMessage(body, await sign(body, "whsec_other"))).rejects.toThrow();
    await expect(gateway.readMessage(body, await sign(body, secret, 1_700_000_000))).rejects.toThrow();
  });
});

describe("what a message means for the register", () => {
  const read = (type: string, object: object, previous_attributes?: object) =>
    readStripeMessage({ id: "evt_1", created: 1_798_000_000, livemode: true, type, data: { object, previous_attributes } } as unknown as Stripe.Event).fact;
  const subscription = { id: "sub_1", customer: "cus_anna", status: "active", cancel_at: null, cancel_at_period_end: false };
  const invoice = { id: "in_1", number: "R-1", customer: "cus_anna", currency: "chf", amount_paid: 2000, amount_due: 2000 };

  it("writes trials, payments, failures, refunds and disputes with their amount and reference", () => {
    expect(read("customer.subscription.created", { ...subscription, status: "trialing" })).toEqual({
      id: "evt_1", kind: "trial_started", happenedAt: new Date(1_798_000_000_000), customerId: "cus_anna", reference: "sub_1", amount: null, currency: null, live: true,
    });
    expect(read("customer.subscription.created", subscription)).toMatchObject({ kind: "subscription_started" });
    expect(read("invoice.paid", invoice)).toMatchObject({ kind: "paid", reference: "R-1", amount: 2000, currency: "chf" });
    expect(read("invoice.paid", { ...invoice, amount_paid: 0 })).toBeNull();
    expect(read("invoice.payment_failed", { ...invoice, amount_paid: 0 })).toMatchObject({ kind: "payment_failed", amount: 2000 });
    expect(read("refund.created", { id: "re_1", customer: null, amount: 500, currency: "chf" })).toMatchObject({ kind: "refunded", reference: "re_1", customerId: null, amount: 500 });
    expect(read("refund.failed", { id: "re_1", customer: { id: "cus_anna" }, amount: 500, currency: "chf" })).toMatchObject({ kind: "refund_failed", customerId: "cus_anna" });
    expect(read("charge.dispute.created", { id: "dp_1", amount: 2000, currency: "chf" })).toMatchObject({ kind: "disputed", reference: "dp_1" });
    expect(read("customer.subscription.deleted", subscription)).toMatchObject({ kind: "subscription_ended" });
  });

  it("writes a cancellation once, however Stripe says it, and when it is taken back", () => {
    const change = (now: object, before: object) => read("customer.subscription.updated", { ...subscription, ...now }, before)?.kind;
    expect(change({ cancel_at_period_end: true }, { cancel_at_period_end: false })).toBe("cancellation_asked");
    expect(change({ cancel_at: 1_799_000_000 }, { cancel_at: null })).toBe("cancellation_asked");
    expect(change({}, { cancel_at: 1_799_000_000 })).toBe("cancellation_withdrawn");
    expect(change({ cancel_at: 1_799_000_000 }, { cancel_at: 1_798_500_000 })).toBeUndefined();
    expect(change({}, { status: "trialing" })).toBeUndefined();
  });
});

describe("the payment page", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("is sold by Stripe, with the free trial and none of the options it refuses then", async () => {
    let sent = new URLSearchParams();
    vi.stubGlobal("fetch", async (address: string | URL, init?: RequestInit) => {
      const path = new URL(address).pathname;
      if (init?.method !== "POST") return Response.json({ object: "list", data: path === "/v1/prices" ? [{ id: "price_pro" }] : [] });
      sent = new URLSearchParams(String(init.body));
      return Response.json({ id: "cs_1", url: "https://checkout.stripe.com/c/pay/cs_1" });
    });

    const request = { customerId: "cus_anna", locale: "it", trialDays: 7, successUrl: "https://example.com/done", cancelUrl: "https://example.com/plans" } as const;
    expect(await new StripeGateway("sk_test_unit", undefined).checkout(request)).toBe("https://checkout.stripe.com/c/pay/cs_1");

    expect(sent.get("managed_payments[enabled]")).toBe("true");
    expect(sent.get("line_items[0][price]")).toBe("price_pro");
    expect(sent.get("subscription_data[trial_period_days]")).toBe("7");
    // https://docs.stripe.com/payments/managed-payments/update-checkout#remove-unsupported-parameters
    expect([...sent.keys()].filter((name) => /^(adaptive_pricing|automatic_tax|tax_id_collection|customer_update|custom_text|payment_method_types)/.test(name))).toEqual([]);
  });
});
