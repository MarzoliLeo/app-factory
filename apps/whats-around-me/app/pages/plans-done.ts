import { redirect } from "react-router";

import type { Route } from "./+types/plans-done";
import { cloudflareContext } from "../../server/cloudflare-context";
import { requireUser } from "../services/auth/current-user";
import { createAuthService, createBilling, createSubscriptionRepository } from "../services/container";

/** Back from Stripe's pages: reads what changed (Stripe's own message may arrive later), then shows the account. */
export async function loader({ request, context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext);
  const user = await requireUser(createAuthService(env, request), request);
  await (await createBilling(env))?.refresh(user);
  const plan = await createSubscriptionRepository(env).planOf(user.id);
  const started = new URL(request.url).searchParams.has("started") && plan !== "free";
  return redirect(started ? "/account?started=1" : "/account");
}
