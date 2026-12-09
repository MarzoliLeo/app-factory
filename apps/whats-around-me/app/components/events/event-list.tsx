import { Link } from "react-router";

import type { EventListing } from "../../models/event-listing";
import { useMessages } from "../../hooks/use-messages";
import { EventCard } from "./event-card/event-card";

type Props = {
  placeName: string;
  /** "12–14 Dec" when the visitor picked dates. */
  datesLabel: string | null;
  events: EventListing[];
  hiddenCount: number;
  incomplete: boolean;
};

/** The results under the search bar: heading, cards, and the sign-up teaser when there are more. */
export function EventList({ placeName, datesLabel, events, hiddenCount, incomplete }: Props) {
  const t = useMessages();

  return (
    <section aria-labelledby="results-heading" className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <h2 id="results-heading" className="animate-fade-in text-base font-extrabold">
        {t.nearHeading(placeName)}
        {datesLabel && <span className="font-semibold text-ink-muted"> · {datesLabel}</span>}
      </h2>
      {incomplete && <p className="text-sm text-warning-ink">{t.someSourcesFailed}</p>}
      {events.length === 0 && <p className="text-ink-muted">{datesLabel ? t.noEventsInRange : t.noEvents}</p>}
      {events.map((event, index) => (
        <EventCard key={event.id} event={event} index={index} />
      ))}
      {hiddenCount > 0 && <SignUpTeaser hiddenCount={hiddenCount} index={events.length} />}
    </section>
  );
}

function SignUpTeaser({ hiddenCount, index }: { hiddenCount: number; index: number }) {
  const t = useMessages();
  return (
    <aside
      className="event-card grid gap-2 rounded-card border border-dashed border-line-strong p-4"
      style={{ "--index": index } as React.CSSProperties}
    >
      <h3 className="font-extrabold">{t.showMoreTitle(hiddenCount)}</h3>
      <p className="text-sm text-ink-muted">{t.showMoreBody}</p>
      <Link to="/sign-up" className="justify-self-start rounded-control bg-accent px-4 py-2 text-sm font-bold text-on-accent">
        {t.showMoreCta}
      </Link>
    </aside>
  );
}
