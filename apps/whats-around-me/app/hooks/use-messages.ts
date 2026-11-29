import { useRouteLoaderData } from "react-router";

import { DEFAULT_LOCALE, messages, type Locale, type Messages } from "../i18n/messages";

export function useLocale(): Locale {
  const data = useRouteLoaderData("root") as { locale: Locale } | undefined;
  return data?.locale ?? DEFAULT_LOCALE;
}

export function useMessages(): Messages {
  return messages[useLocale()];
}
