/** A problem worth knowing about, from the server or from a visitor's browser. */
export interface ErrorReport {
  source: "server" | "client";
  kind: string;
  message: string;
  path: string;
  detail?: string | null;
  userAgent?: string | null;
}

/** Longest stack or detail kept: enough to find the line, not enough to fill the database. */
export const MAX_DETAIL_LENGTH = 4000;

/**
 * The address to record: the path, plus the query only on the search page (place and dates help reproduce it).
 * Other queries may carry tokens (email links), so they are dropped.
 */
export function reportedPath(url: URL): string {
  return url.pathname === "/" || url.pathname === "/_.data" ? `${url.pathname}${url.search}` : url.pathname;
}

/** A short code people can read out ("A1B2C3D4"), shown on the error page and stored with the report. */
export function newReportId(): string {
  return crypto.randomUUID().replaceAll("-", "").slice(0, 8).toUpperCase();
}

/** Message and stack of anything thrown: errors, strings, rejected promises. */
export function describeError(error: unknown): { message: string; detail: string | null } {
  if (error instanceof Error) return { message: error.message || error.name, detail: error.stack?.slice(0, MAX_DETAIL_LENGTH) ?? null };
  return { message: String(error).slice(0, 500), detail: null };
}
