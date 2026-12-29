import type { Route } from "./+types/stripe-webhook";
import { cloudflareContext } from "../../server/cloudflare-context";
import { createBilling } from "../services/container";

/** Stripe's messages are a few KB. */
const MAX_BYTES = 200_000;

/**
 * POST /stripe/webhook: Stripe tells us that a subscription changed (renewed, not paid, cancelled…). Only signed
 * messages count. Any other error answers 500 on purpose: Stripe sends the message again, for days.
 */
export async function action({ request, context }: Route.ActionArgs) {
  const signature = request.headers.get("stripe-signature");
  if (!signature || Number(request.headers.get("Content-Length") ?? 0) > MAX_BYTES) return new Response(null, { status: 400 });
  const billing = await createBilling(context.get(cloudflareContext).env);
  if (!billing) return new Response(null, { status: 404 });
  return new Response(null, { status: (await billing.receive(await request.text(), signature)) ? 200 : 400 });
}
