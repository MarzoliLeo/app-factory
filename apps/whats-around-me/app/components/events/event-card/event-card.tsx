import type { EventListing } from "../../../models/event-listing";
import { useHydrated } from "../../../hooks/use-hydrated";
import { useLocale, useMessages } from "../../../hooks/use-messages";
import { formatKm } from "../../../i18n/format";
import { SaveButton } from "../../saved/save-button";
import { DateSign } from "./date-sign";
import { EventActions } from "./event-actions";
import { EventFacts } from "./event-facts";
import { EventPhoto } from "./event-photo";
import { PhotoCredit } from "./photo-credit";
import { SourceLink } from "./source-link";
import { useTravelText } from "./travel";

type Props = {
  event: EventListing;
  /** The day on the date sign: the next day it is on, or the day picked in the day filter. */
  day: string;
  /** Position in the list, used to stagger the entrance animation. */
  index: number;
  /** Whether the signed-in user saved it. */
  saved: boolean;
  /** Show the day it ends instead of the day it is on (events already running). */
  showEnd?: boolean;
  /** The heart in the corner; the map panel puts it next to Directions instead, away from its Close button. */
  showSave?: boolean;
};

/**
 * One event. Closed: date sign, category, title, source excerpt, distance, a small picture with the heart to save it.
 * Open: the link to the event's page, the picture in large with its credit, facts and directions.
 * The heart sits outside <details>, so tapping it saves without opening or closing the card.
 * The open part is hidden until tapped, so the server does not render it: it was more than half of each card's HTML
 * and of the server's CPU for a search (measured 2026-12-13). The browser adds it right after the page loads.
 */
export function EventCard({ event, day, index, saved, showEnd = false, showSave = true }: Props) {
  const t = useMessages();
  const locale = useLocale();
  const travelText = useTravelText(event.travel);
  const hydrated = useHydrated();

  return (
    <div className="event-card relative" style={{ "--index": index } as React.CSSProperties}>
      <details className="event-details group rounded-card border border-line bg-surface transition-colors open:border-line-strong">
        <summary className="grid cursor-pointer grid-cols-[3.25rem_minmax(0,1fr)_4.5rem] gap-3 p-3 group-open:grid-cols-[3.25rem_minmax(0,1fr)] group-open:pr-12">
          {showEnd ? <DateSign day={event.lastDay} until /> : <DateSign day={day} />}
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
          <EventPhoto image={event.image} className="size-18 rounded-control group-open:hidden" />
        </summary>

        {hydrated && (
          <div className="grid gap-3 px-3 pb-3">
            <SourceLink source={event.source} />
            {event.image && (
              <figure className="grid gap-1">
                <EventPhoto image={event.image} className="aspect-[2/1] w-full rounded-control" />
                <PhotoCredit image={event.image} />
              </figure>
            )}
            <EventFacts event={event} />
            <EventActions event={event} />
          </div>
        )}
      </details>
      {showSave && (
        <div className="absolute top-1 right-1 rounded-full bg-surface/85 shadow-sm backdrop-blur-sm">
          <SaveButton event={event} day={day} saved={saved} />
        </div>
      )}
    </div>
  );
}
