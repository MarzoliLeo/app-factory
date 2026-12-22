import type { Route } from "./+types/engagement";
import { cloudflareContext } from "../../server/cloudflare-context";
import { dayIn } from "../models/time-zone";
import { createEngagementRepository } from "../services/container";
import { parseEngagement } from "../services/engagement/engagement-input";

/** POST /engagement: one more event opened, saved or followed (engagement-reporter.ts). Always 204: nobody waits for it. */
export async function action({ request, context }: Route.ActionArgs) {
  const engagement = parseEngagement(await request.text());
  if (engagement) {
    const { env } = context.get(cloudflareContext);
    await createEngagementRepository(env).count(engagement.eventId, engagement.action, dayIn(new Date(), "UTC"));
  }
  return new Response(null, { status: 204 });
}
