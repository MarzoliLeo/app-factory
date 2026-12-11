import type { Route } from "./+types/client-error";
import { createErrorLogger } from "../services/container";
import { parseClientError } from "../services/logging/client-error-input";

/**
 * POST /log: a visitor's browser reports an error it hit (see services/logging/browser-error-reporter.ts).
 * Answers 204 in any case, so a broken report never shows anything to the visitor.
 */
export async function action({ request }: Route.ActionArgs) {
  const report = parseClientError(await request.text());
  if (report) {
    const { id, ...rest } = report;
    createErrorLogger().report({ source: "client", ...rest, userAgent: request.headers.get("user-agent") }, id);
  }
  return new Response(null, { status: 204 });
}
