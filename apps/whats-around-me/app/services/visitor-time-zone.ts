import { data } from "react-router";

import type { CloudflareRequestContext } from "../../server/cloudflare-context";
import { reportedPath } from "../models/error-report";
import { isTimeZone, TIME_ZONE_UNKNOWN } from "../models/time-zone";
import { ErrorLogger } from "./logging/error-logger";

/**
 * The time zone Cloudflare found for the visitor's IP address (request.cf.timezone, read in server/worker.ts),
 * the only source of "today" for the pages. Without it the page stops with an error instead of guessing:
 * a wrong day would show the wrong events and reminders.
 */
export function visitorTimeZone(cloudflare: CloudflareRequestContext, request: Request): string {
  if (isTimeZone(cloudflare.timeZone)) return cloudflare.timeZone;
  new ErrorLogger().report({
    source: "server",
    kind: "time-zone-unknown",
    message: `Cloudflare gave no usable time zone (${JSON.stringify(cloudflare.timeZone)})`,
    path: reportedPath(new URL(request.url)),
    userAgent: request.headers.get("user-agent"),
  });
  throw data({ reason: TIME_ZONE_UNKNOWN }, { status: 500 });
}
