import { redirect } from "react-router";

import type { Route } from "./+types/set-language";
import { localeCookie } from "../i18n/locale-cookie";
import { isLocale } from "../i18n/messages";
import { inLanguage } from "../models/town-page";
import { safeRedirectTarget } from "../services/security/safe-redirect";

/**
 * POST /language with `locale` and `redirectTo`: stores the language and goes back to the same page (a town page has an address per language).
 * No page of its own (resource route).
 */
export async function action({ request }: Route.ActionArgs) {
  const form = await request.formData();
  const target = safeRedirectTarget(form.get("redirectTo"));
  const locale = form.get("locale");
  if (!isLocale(locale)) return redirect(target);
  return redirect(inLanguage(target, locale), { headers: { "Set-Cookie": await localeCookie.serialize(locale) } });
}
