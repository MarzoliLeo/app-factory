import { createCookie } from "react-router";

import { DEFAULT_LOCALE, isLocale, type Locale } from "./messages";

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

/** Remembers the language the visitor picked. Only "en" or "it" are ever stored. */
export const localeCookie = createCookie("locale", {
  path: "/",
  sameSite: "lax",
  httpOnly: true,
  maxAge: ONE_YEAR_SECONDS,
});

export async function localeFromRequest(request: Request): Promise<Locale> {
  const stored: unknown = await localeCookie.parse(request.headers.get("Cookie"));
  return isLocale(stored) ? stored : DEFAULT_LOCALE;
}
