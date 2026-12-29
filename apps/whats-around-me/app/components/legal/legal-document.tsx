import { useLocale, useMessages } from "../../hooks/use-messages";
import { formatFullDay } from "../../i18n/format";
import type { LegalText } from "../../i18n/legal/legal-text";
import type { Locale } from "../../i18n/messages";
import { LEGAL_VERSION } from "../../models/legal";

/** The terms or the privacy page: the short version first, then the sections. */
export function LegalDocument({ text }: { text: Record<Locale, LegalText> }) {
  const t = useMessages().legal;
  const locale = useLocale();
  const { title, summary, sections } = text[locale];
  return (
    <article className="animate-fade-in mx-auto grid w-full max-w-2xl gap-7 pb-6">
      <header className="grid gap-2">
        <h1 className="text-[1.625rem] leading-tight font-extrabold tracking-tight md:text-[2rem]">{title}</h1>
        <p className="text-sm text-muted">{t.updated(formatFullDay(LEGAL_VERSION, locale))}</p>
        <p className="mt-2 rounded-card bg-accent-soft px-4 py-3.5 font-semibold text-foreground">{summary}</p>
      </header>
      {sections.map(({ title: heading, paragraphs = [], points = [], after }) => (
        <section key={heading} className="grid gap-2 leading-relaxed">
          <h2 className="text-lg font-bold">{heading}</h2>
          {paragraphs.map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
          {points.length > 0 && (
            <ul className="grid list-disc gap-1.5 ps-5 marker:text-accent">
              {points.map((point) => (
                <li key={point}>{point}</li>
              ))}
            </ul>
          )}
          {after && <p>{after}</p>}
        </section>
      ))}
    </article>
  );
}
