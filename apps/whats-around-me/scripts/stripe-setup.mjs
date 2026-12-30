// Prepares a Stripe account for the Pro plan: product, price, the page to manage the subscription and, with --online,
// the address where Stripe sends its messages. Can be run again: what is there already is updated, never doubled.
//
//   node --env-file=.dev.vars scripts/stripe-setup.mjs            the account of STRIPE_SECRET_KEY in .dev.vars
//   node --env-file=.dev.vars scripts/stripe-setup.mjs --online   also the messages to the published site, and the two
//                                                                 secrets of the Worker (they are never printed)
//
// Only with the test key of a Sandbox. Before real payments: docs/payments.md.
import { spawnSync } from "node:child_process";
import Stripe from "stripe";

const SITE = "https://whatsaroundme.app-factory.ch";
const PRICE = { lookupKey: "pro-monthly-chf", amount: 2000, currency: "chf" };
const PRODUCT_ID = "whats-around-me-pro";
/** Software used online by private people: what Stripe needs to know to apply the right VAT. */
const TAX_CODE = "txcd_10103000";
const EVENTS = ["customer.subscription.created", "customer.subscription.updated", "customer.subscription.deleted", "customer.subscription.paused", "customer.subscription.resumed",
  // For the register of payments (app/services/billing/stripe-messages.ts).
  "invoice.paid", "invoice.payment_failed", "refund.created", "refund.failed", "charge.dispute.created"];

const key = process.env.STRIPE_SECRET_KEY;
if (!key) stop("STRIPE_SECRET_KEY is missing in .dev.vars.");
if (!/^(sk|rk)_test_/.test(key)) stop("This is not a test key (sk_test_…): nothing was changed.");
const stripe = new Stripe(key);

try {
  const product = await saveProduct();
  const price = await savePrice(product.id);
  await savePortal();
  await checkManagedPayments(price);
  if (process.argv.includes("--online")) await goOnline();
} catch (error) {
  if (!(error instanceof Stripe.errors.StripeError)) throw error;
  stop(`Stripe refused: ${error.message}`);
}

async function saveProduct() {
  const details = { name: "What's around me? Pro", tax_code: TAX_CODE };
  const found = await stripe.products.retrieve(PRODUCT_ID).catch((error) => (error.code === "resource_missing" ? null : Promise.reject(error)));
  const product = found ? await stripe.products.update(PRODUCT_ID, { ...details, active: true }) : await stripe.products.create({ id: PRODUCT_ID, ...details });
  console.log("Product ready:", product.name);
  return product;
}

/** A price cannot change in Stripe: a new one takes the name of the old one, and who already pays keeps the old amount. */
async function savePrice(product) {
  const { data } = await stripe.prices.list({ lookup_keys: [PRICE.lookupKey], active: true });
  let price = data[0];
  if (price?.unit_amount !== PRICE.amount || price.tax_behavior !== "inclusive") {
    price = await stripe.prices.create({
      product,
      currency: PRICE.currency,
      unit_amount: PRICE.amount,
      recurring: { interval: "month" },
      tax_behavior: "inclusive",
      lookup_key: PRICE.lookupKey,
      transfer_lookup_key: true,
    });
  }
  console.log(`Price ready: CHF ${PRICE.amount / 100} a month, VAT included`);
  return price;
}

/** Card, billing details, invoices, and cancelling at the end of the paid period. */
async function savePortal() {
  const settings = {
    default_return_url: `${SITE}/account`,
    features: {
      customer_update: { enabled: true, allowed_updates: ["name", "address"] },
      invoice_history: { enabled: true },
      payment_method_update: { enabled: true },
      subscription_cancel: { enabled: true, mode: "at_period_end" },
    },
  };
  const { data } = await stripe.billingPortal.configurations.list({ is_default: true, limit: 1 });
  if (data[0]) await stripe.billingPortal.configurations.update(data[0].id, settings);
  else await stripe.billingPortal.configurations.create(settings);
  console.log("Page to manage the subscription ready");
}

/**
 * Stripe sells for us and takes care of the VAT (Managed Payments), but only after it is turned on by hand in the
 * Dashboard. A payment page opened and closed at once tells whether it is. Without it the rest of the app still works.
 */
async function checkManagedPayments(price) {
  try {
    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: price.id, quantity: 1 }],
      managed_payments: { enabled: true },
      success_url: SITE,
    });
    await stripe.checkout.sessions.expire(session.id);
    console.log("Managed Payments ready: Stripe takes care of the VAT");
  } catch (error) {
    if (!(error instanceof Stripe.errors.StripeInvalidRequestError)) throw error;
    console.warn(`\nManaged Payments is not ready, so nobody can subscribe yet. Stripe says: ${error.message}`);
    console.warn("Turn it on in your Sandbox: https://dashboard.stripe.com/settings/managed-payments\n");
  }
}

async function goOnline() {
  const url = `${SITE}/stripe/webhook`;
  const { data } = await stripe.webhookEndpoints.list({ limit: 100 });
  const known = data.find((endpoint) => endpoint.url === url);
  if (known) {
    // The signing secret is given only once, at creation: the Worker has it already.
    await stripe.webhookEndpoints.update(known.id, { enabled_events: EVENTS });
    console.log("Messages to the published site updated");
    return;
  }
  const { secret } = await stripe.webhookEndpoints.create({ url, enabled_events: EVENTS });
  putSecret("STRIPE_SECRET_KEY", key);
  putSecret("STRIPE_WEBHOOK_SECRET", secret);
  console.log("Messages to the published site ready");
}

function putSecret(name, value) {
  const { status, stderr } = spawnSync(`npx wrangler secret put ${name}`, { input: value, shell: true, encoding: "utf8" });
  if (status !== 0) stop(`Could not save ${name} in the Worker: ${stderr}`);
}

function stop(problem) {
  console.error(problem);
  process.exit(1);
}
