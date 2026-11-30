import type { Route } from "./+types/auth-api";
import { cloudflareContext } from "../../server/cloudflare-context";
import { createAuthService } from "../services/container";

/**
 * /api/auth/* — Better Auth's own endpoints (resource route, no page).
 * Used by our forms through callAuthEndpoint, and directly by the link in the verification email.
 */
export function loader({ request, context }: Route.LoaderArgs) {
  return createAuthService(context.get(cloudflareContext).env, request).handler(request);
}

export function action({ request, context }: Route.ActionArgs) {
  return createAuthService(context.get(cloudflareContext).env, request).handler(request);
}
