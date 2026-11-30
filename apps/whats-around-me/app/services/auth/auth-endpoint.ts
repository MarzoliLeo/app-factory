import type { Auth } from "./auth";

export type AuthEndpointResult =
  | { ok: true; setCookie: string[]; body: Record<string, unknown> | null }
  | { ok: false; status: number; code: string | null };

/**
 * Calls one of Better Auth's HTTP endpoints (e.g. "/sign-in/email") on behalf of a form submitted to our pages.
 * Going through the HTTP handler, instead of calling auth.api directly, keeps all of its protections:
 * attempt limits per IP address and the check that the request comes from our own site (against CSRF).
 */
export async function callAuthEndpoint(
  auth: Auth,
  request: Request,
  path: string,
  body: Record<string, unknown>,
): Promise<AuthEndpointResult> {
  const url = new URL(`/api/auth${path}`, request.url);
  const headers = new Headers(request.headers);
  headers.set("Content-Type", "application/json");
  headers.delete("Content-Length");

  const response = await auth.handler(new Request(url, { method: "POST", headers, body: JSON.stringify(body) }));
  if (response.ok) {
    const json = (await response.json().catch(() => null)) as Record<string, unknown> | null;
    return { ok: true, setCookie: response.headers.getSetCookie(), body: json };
  }

  const error = (await response.json().catch(() => null)) as { code?: string } | null;
  return { ok: false, status: response.status, code: error?.code ?? null };
}

/** Headers that carry the session cookies of a successful sign-in or sign-out into a redirect. */
export function cookieHeaders(setCookie: string[]): Headers {
  const headers = new Headers();
  for (const cookie of setCookie) headers.append("Set-Cookie", cookie);
  return headers;
}
