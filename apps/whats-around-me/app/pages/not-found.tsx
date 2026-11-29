import { data, Link } from "react-router";

import { useMessages } from "../hooks/use-messages";

/** Answers 404 to unknown addresses (old links, browser probes like /manifest.json). */
export function loader() {
  return data(null, { status: 404 });
}

export default function NotFoundPage() {
  const t = useMessages();
  return (
    <section className="animate-fade-in grid justify-items-start gap-2">
      <h1 className="text-xl font-extrabold">{t.notFoundTitle}</h1>
      <p className="text-ink-muted">{t.notFoundBody}</p>
      <Link to="/" className="mt-2 rounded-control bg-accent px-4 py-2 text-sm font-bold text-on-accent">
        {t.backToEvents}
      </Link>
    </section>
  );
}
