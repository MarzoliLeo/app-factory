import { Form, useLocation } from "react-router";

import { useLocale, useMessages } from "../../hooks/use-messages";
import { LOCALES } from "../../i18n/messages";
import { segmentedItem, segmentedTrack } from "../ui/segmented";

/** EN | IT switch. A plain form, so it works without JavaScript; the server stores the choice in a cookie. */
export function LanguageSwitcher() {
  const t = useMessages();
  const current = useLocale();
  const { pathname, search } = useLocation();

  return (
    <Form method="post" action="/language" aria-label={t.languageLabel} className={`${segmentedTrack} p-0.5`}>
      <input type="hidden" name="redirectTo" value={pathname + search} />
      {LOCALES.map((locale) => (
        <button
          key={locale}
          type="submit"
          name="locale"
          value={locale}
          aria-pressed={locale === current}
          className={`px-2 py-0.5 text-[0.7rem] font-semibold uppercase ${segmentedItem(locale === current)}`}
        >
          {locale}
        </button>
      ))}
    </Form>
  );
}
