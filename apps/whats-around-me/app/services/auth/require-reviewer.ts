import { data } from "react-router";

import type { CloudflareRequestContext } from "../../../server/cloudflare-context";
import { createAuthService, createReviewers } from "../container";
import { requireUser, requireUserOrRefuse, type CurrentUser } from "./current-user";

/**
 * For the reviewer's pages. Signed out, for example from the link in an email: sign in first, then back. For any other
 * account the page does not exist (404).
 */
export async function requireReviewer({ env }: CloudflareRequestContext, request: Request): Promise<void> {
  refuseOthers(env, await requireUser(createAuthService(env, request), request));
}

/** The same for what those pages send. */
export async function requireReviewerOrRefuse({ env }: CloudflareRequestContext, request: Request): Promise<void> {
  refuseOthers(env, await requireUserOrRefuse(createAuthService(env, request), request));
}

function refuseOthers(env: Env, user: CurrentUser): void {
  if (!createReviewers(env).includes(user)) throw data(null, { status: 404 });
}
