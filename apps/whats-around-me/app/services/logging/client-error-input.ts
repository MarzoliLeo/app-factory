import { z } from "zod";

import { MAX_DETAIL_LENGTH } from "../../models/error-report";

/** What a browser may send to /log: short texts only, never trusted beyond their length and shape. */
const clientErrorSchema = z.object({
  id: z.string().regex(/^[A-Z0-9]{8}$/),
  kind: z.enum(["error-page", "window-error", "unhandled-rejection", "event-not-sent"]),
  message: z.string().min(1).max(500),
  path: z.string().startsWith("/").max(500),
  detail: z.string().max(MAX_DETAIL_LENGTH).nullable(),
});

export type ClientError = z.infer<typeof clientErrorSchema>;

/** Biggest body accepted: a report is a few KB; anything bigger is not ours. */
export const MAX_CLIENT_ERROR_BYTES = 8 * 1024;

export function parseClientError(body: string): ClientError | null {
  if (body.length > MAX_CLIENT_ERROR_BYTES) return null;
  try {
    const result = clientErrorSchema.safeParse(JSON.parse(body));
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}
