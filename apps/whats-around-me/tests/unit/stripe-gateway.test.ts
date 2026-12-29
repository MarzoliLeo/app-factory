import Stripe from "stripe";
import { afterEach, describe, expect, it, vi } from "vitest";

import { StripeGateway } from "../../app/services/billing/stripe-gateway";

// The signature is checked by Stripe's own library, without contacting Stripe.
describe("a message from Stripe", () => {
  const secret = "whsec_test";
  const gateway = new StripeGateway("sk_test_unit", secret);
  const message = (type: string) => JSON.stringify({ id: "evt_1", object: "event", type, data: { object: { customer: "cus_anna" } } });
  const sign = (payload: string, key = secret, timestamp?: number) => new Stripe("sk_test_unit").webhooks.generateTestHeaderStringAsync({ payload, secret: key, timestamp });

  it("is accepted when signed, and says whose subscription changed", async () => {
    const body = message("customer.subscription.updated");
    expect(await gateway.customerOfMessage(body, await sign(body))).toBe("cus_anna");
    const other = message("invoice.paid");
    expect(await gateway.customerOfMessage(other, await sign(other))).toBeNull();
  });

  it("is refused when changed, signed by someone else, or old", async () => {
    const body = message("customer.subscription.updated");
    await expect(gateway.customerOfMessage(body.replace("anna", "bruno"), await sign(body))).rejects.toThrow();
    await expect(gateway.customerOfMessage(body, await sign(body, "whsec_other"))).rejects.toThrow();
    await expect(gateway.customerOfMessage(body, await sign(body, secret, 1_700_000_000))).rejects.toThrow();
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
