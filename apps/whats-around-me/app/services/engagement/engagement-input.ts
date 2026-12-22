import { z } from "zod";

import { ENGAGEMENT_ACTIONS } from "../../models/engagement";

const engagementSchema = z.object({
  eventId: z.string().min(1).max(300),
  action: z.enum(ENGAGEMENT_ACTIONS),
});

export type Engagement = z.infer<typeof engagementSchema>;

/** What a browser sent to /engagement; null when it is not ours. */
export function parseEngagement(body: string): Engagement | null {
  if (body.length > 1024) return null;
  try {
    return engagementSchema.safeParse(JSON.parse(body)).data ?? null;
  } catch {
    return null;
  }
}
