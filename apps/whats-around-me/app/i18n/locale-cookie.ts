import { createCookie } from "react-router";

import { readTownPath } from "../models/town-page";
import { DEFAULT_LOCALE, isLocale, type Locale } from "./messages";

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

/** Remembers the language the visitor picked. Only "en" or "it" are ever stored. */
export const localeCookie = createCookie("locale", {
  path: "/",
  sameSite: "lax",
  httpOnly: true,
  maxAge: ONE_YEAR_SECONDS,
});

/** The page's own language on the town pages (/it/lugano), otherwise the one the visitor picked. */
export async function localeFromRequest(request: Request): Promise<Locale> {
  const page = readTownPath(new URL(request.url).pathname);
  if (page) return page.locale;
  const stored: unknown = await localeCookie.parse(request.headers.get("Cookie"));
  return isLocale(stored) ? stored : DEFAULT_LOCALE;
}
