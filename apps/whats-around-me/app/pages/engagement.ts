import type { Route } from "./+types/engagement";
import { cloudflareContext } from "../../server/cloudflare-context";
import { submissionIdOf } from "../models/event-submission";
import { dayIn } from "../models/time-zone";
import { getCurrentUser } from "../services/auth/current-user";
import { createAuthService, createEngagementRepository } from "../services/container";
import { parseEngagement } from "../services/engagement/engagement-input";

/** POST /engagement: one more event opened, saved or followed (engagement-reporter.ts). Always 204: nobody waits for it. */
export async function action({ request, context }: Route.ActionArgs) {
  const engagement = parseEngagement(await request.text());
  if (engagement) {
    const { env } = context.get(cloudflareContext);
    const { eventId, action } = engagement;
    const totals = createEngagementRepository(env);
    await totals.count(eventId, action, dayIn(new Date(), "UTC"));
    const submissionId = submissionIdOf(eventId);
    if (submissionId && (action === "opened" || action === "saved")) {
      const user = await getCurrentUser(createAuthService(env, request), request);
      await totals.countForAuthor(submissionId, action, user?.id ?? null);
    }
  }
  return new Response(null, { status: 204 });
}
