import { redirect } from "react-router";

import type { Route } from "./+types/set-language";
import { localeCookie } from "../i18n/locale-cookie";
import { isLocale } from "../i18n/messages";

/**
 * POST /language with `locale` and `redirectTo`: stores the language and goes back to the same page.
 * No page of its own (resource route).
 */
export async function action({ request }: Route.ActionArgs) {
  const form = await request.formData();
  const target = safeRedirectTarget(form.get("redirectTo"));
  const locale = form.get("locale");
  if (!isLocale(locale)) return redirect(target);
  return redirect(target, { headers: { "Set-Cookie": await localeCookie.serialize(locale) } });
}

/** Only paths on this site: "/x" yes, "//evil.com" or "https://…" no (prevents open redirects). */
function safeRedirectTarget(value: FormDataEntryValue | null): string {
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//") ? value : "/";
}
