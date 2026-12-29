import { Link } from "react-router";

import { useMessages } from "../../hooks/use-messages";

/** At the bottom of the pages, next to the sources. */
export function LegalLinks() {
  const t = useMessages().legal;
  const look = "whitespace-nowrap rounded-field px-3 py-2 text-sm font-medium text-muted transition-colors hover:text-foreground";
  return (
    <>
      <Link to="/terms" className={look}>
        {t.terms}
      </Link>
      <Link to="/privacy" className={look}>
        {t.privacy}
      </Link>
    </>
  );
}

/** Inside a sentence; in a new tab, so what was being filled in stays there. */
function LegalLink({ to, children }: { to: "/terms" | "/privacy"; children: React.ReactNode }) {
  return (
    <a href={to} target="_blank" className="font-semibold underline underline-offset-3">
      {children}
    </a>
  );
}

/** A sentence with the two links inside, from its parts (i18n/legal-messages.ts). */
export function LegalSentence({ parts: [start, terms, middle, privacy, end] }: { parts: string[] }) {
  return (
    <span>
      {start}
      <LegalLink to="/terms">{terms}</LegalLink>
      {middle}
      <LegalLink to="/privacy">{privacy}</LegalLink>
      {end}
    </span>
  );
}
