import { data } from "react-router";

import { ButtonLink } from "../components/ui/button-link";

import { useMessages } from "../hooks/use-messages";

/** Answers 404 to unknown addresses (old links, browser probes like /manifest.json). */
export function loader() {
  return data(null, { status: 404 });
}

export default function NotFoundPage() {
  const t = useMessages();
  return (
    <section className="animate-fade-in grid justify-items-start gap-2">
      <h1 className="text-xl font-extrabold tracking-tight">{t.notFoundTitle}</h1>
      <p className="text-muted">{t.notFoundBody}</p>
      <ButtonLink to="/" className="mt-2">
        {t.backToEvents}
      </ButtonLink>
    </section>
  );
}
