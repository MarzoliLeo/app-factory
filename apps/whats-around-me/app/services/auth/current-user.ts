import { redirect } from "react-router";

import type { Auth } from "./auth";

/** What pages need to know about the signed-in person. Nothing else leaves the server. */
export interface CurrentUser {
  id: string;
  email: string;
}

/** The signed-in user, or null for anonymous visitors. */
export async function getCurrentUser(auth: Auth, request: Request): Promise<CurrentUser | null> {
  const result = await auth.api.getSession({ headers: request.headers });
  return result ? { id: result.user.id, email: result.user.email } : null;
}

/** For pages that need an account: anonymous visitors are sent to sign in, then brought back. */
export async function requireUser(auth: Auth, request: Request): Promise<CurrentUser> {
  const user = await getCurrentUser(auth, request);
  if (user) return user;
  const url = new URL(request.url);
  throw redirect(`/sign-in?redirectTo=${encodeURIComponent(url.pathname + url.search)}`);
}
