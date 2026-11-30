import { useRouteLoaderData } from "react-router";

import { DEFAULT_LOCALE, messages, type Locale, type Messages } from "../i18n/messages";

export function useLocale(): Locale {
  const data = useRouteLoaderData("root") as { locale: Locale } | undefined;
  return data?.locale ?? DEFAULT_LOCALE;
}

/** True when someone is signed in (read from the root loader). */
export function useSignedIn(): boolean {
  const data = useRouteLoaderData("root") as { signedIn: boolean } | undefined;
  return data?.signedIn ?? false;
}

export function useMessages(): Messages {
  return messages[useLocale()];
}
