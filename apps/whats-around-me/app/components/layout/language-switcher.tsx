import { Form, useLocation } from "react-router";

import { useLocale, useMessages } from "../../hooks/use-messages";
import { LOCALES } from "../../i18n/messages";

/** EN | IT toggle. A plain form, so it works without JavaScript; the server stores the choice in a cookie. */
export function LanguageSwitcher() {
  const t = useMessages();
  const current = useLocale();
  const { pathname, search } = useLocation();

  return (
    <Form method="post" action="/language" aria-label={t.languageLabel} className="flex rounded-control border border-line p-0.5">
      <input type="hidden" name="redirectTo" value={pathname + search} />
      {LOCALES.map((locale) => (
        <button
          key={locale}
          type="submit"
          name="locale"
          value={locale}
          aria-pressed={locale === current}
          className="rounded-[calc(var(--radius-control)-2px)] px-2 py-1 text-xs font-bold tracking-wider text-ink-muted uppercase transition-colors aria-pressed:bg-sign aria-pressed:text-on-sign"
        >
          {locale}
        </button>
      ))}
    </Form>
  );
}
