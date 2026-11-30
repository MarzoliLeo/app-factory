import { redirect } from "react-router";

import type { Auth } from "./auth";
import { callAuthEndpoint, cookieHeaders } from "./auth-endpoint";
import type { SocialProvider } from "./social-providers";

/**
 * Starts "Continue with Google / Microsoft": Better Auth returns the provider's sign-in page,
 * and a short-lived cookie that proves, on the way back, that the request started here.
 */
export async function startSocialSignIn(auth: Auth, request: Request, provider: SocialProvider, callbackURL: string) {
  const result = await callAuthEndpoint(auth, request, "/sign-in/social", {
    provider,
    callbackURL,
    errorCallbackURL: "/sign-in?error=social",
  });
  if (result.ok && typeof result.body?.url === "string") {
    return redirect(result.body.url, { headers: cookieHeaders(result.setCookie) });
  }
  console.error("Social sign-in could not start", result);
  return redirect("/sign-in?error=social");
}
