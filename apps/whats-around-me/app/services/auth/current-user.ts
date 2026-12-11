import { data, redirect } from "react-router";

import type { Auth } from "./auth";

/** What pages need to know about the signed-in person. Nothing else leaves the server. */
export interface CurrentUser {
  id: string;
  email: string;
}

/** Better Auth's session cookie ("__Secure-" is added on https). Without it nobody is signed in. */
const SESSION_COOKIE = /(?:^|;\s*)(?:__Secure-)?better-auth\.session_token=/;

/** One lookup per request: the root page and the page itself both ask, and each lookup costs CPU and a query. */
const lookups = new WeakMap<Request, Promise<CurrentUser | null>>();

/** The signed-in user, or null for anonymous visitors. */
export function getCurrentUser(auth: Auth, request: Request): Promise<CurrentUser | null> {
  if (!SESSION_COOKIE.test(request.headers.get("Cookie") ?? "")) return Promise.resolve(null);
  let lookup = lookups.get(request);
  if (!lookup) {
    lookup = auth.api
      .getSession({ headers: request.headers })
      .then((result) => (result ? { id: result.user.id, email: result.user.email } : null));
    lookups.set(request, lookup);
  }
  return lookup;
}

/** For pages that need an account: anonymous visitors are sent to sign in, then brought back. */
export async function requireUser(auth: Auth, request: Request): Promise<CurrentUser> {
  const user = await getCurrentUser(auth, request);
  if (user) return user;
  const url = new URL(request.url);
  throw redirect(`/sign-in?redirectTo=${encodeURIComponent(url.pathname + url.search)}`);
}

/**
 * For form submissions and files that need an account (save, reminder, calendar): anonymous requests are
 * refused with 401 on the server, whatever the page showed. Hiding a button is never the protection.
 */
export async function requireUserOrRefuse(auth: Auth, request: Request): Promise<CurrentUser> {
  const user = await getCurrentUser(auth, request);
  if (user) return user;
  throw data({ error: "signInRequired" }, { status: 401 });
}
