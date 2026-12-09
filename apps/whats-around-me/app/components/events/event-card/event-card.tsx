import type { EventListing } from "../../../models/event-listing";
import { useLocale, useMessages } from "../../../hooks/use-messages";
import { formatKm } from "../../../i18n/format";
import { DateSign } from "./date-sign";
import { EventActions } from "./event-actions";
import { EventFacts } from "./event-facts";
import { useTravelText } from "./travel";

type Props = {
  event: EventListing;
  /** Position in the list, used to stagger the entrance animation. */
  index: number;
};

/**
 * One event. Closed: date sign, category, title, source excerpt, distance.
 * Open: facts and actions. Built on <details>, so it opens and closes even without JavaScript.
 */
export function EventCard({ event, index }: Props) {
  const t = useMessages();
  const locale = useLocale();
  const travelText = useTravelText(event.travel);

  return (
    <details
      className="event-card group rounded-card border border-line bg-surface transition-colors open:border-line-strong"
      style={{ "--index": index } as React.CSSProperties}
    >
      <summary className="grid cursor-pointer grid-cols-[3.25rem_1fr] gap-3 p-3">
        <DateSign day={event.nextDay} />
        <div className="grid min-w-0 gap-1">
          <span className="text-[0.68rem] font-bold tracking-wider text-accent-ink uppercase">{t.category[event.category]}</span>
          <h3 className="text-base leading-snug font-extrabold text-balance">{event.title}</h3>
          {event.description && (
            <p className="line-clamp-2 text-sm leading-snug text-ink-muted group-open:line-clamp-none">{event.description}</p>
          )}
          <span className="text-xs font-semibold text-ink-muted group-open:hidden">
            {t.distanceShort(formatKm(event.distanceKm, locale), travelText)}
          </span>
        </div>
      </summary>

      <div className="grid gap-3 px-3 pb-3">
        <EventFacts event={event} />
        <EventActions event={event} />
      </div>
    </details>
  );
}
