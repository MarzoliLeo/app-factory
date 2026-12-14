import type { EventListing } from "../../models/event-listing";
import { useMessages } from "../../hooks/use-messages";
import { DateSign } from "../events/event-card/date-sign";
import { EventFacts } from "../events/event-card/event-facts";
import { EventPhoto } from "../events/event-card/event-photo";
import { PhotoCredit } from "../events/event-card/photo-credit";
import { SourceLink } from "../events/event-card/source-link";

/**
 * The event in the map panel, always whole: the same information as an open card in the list (full description,
 * event page, how to get there, when, hours, with whom), without anything to tap open.
 * The picture stays small so the map keeps most of the screen; its credit is under the facts.
 */
export function EventSheetCard({ event }: { event: EventListing }) {
  const t = useMessages();
  return (
    <article className="event-card grid gap-3 rounded-card border border-line-strong bg-surface p-3">
      <div className="grid grid-cols-[3.25rem_minmax(0,1fr)_4.5rem] gap-3">
        {event.ongoing ? <DateSign day={event.lastDay} until /> : <DateSign day={event.nextDay} />}
        <div className="grid min-w-0 content-start gap-1">
          <span className="text-[0.68rem] font-bold tracking-wider text-accent-ink uppercase">{t.category[event.category]}</span>
          <h3 className="text-base leading-snug font-extrabold text-balance">{event.title}</h3>
        </div>
        <EventPhoto image={event.image} className="size-18 rounded-control" />
      </div>
      {event.description && <p className="text-sm leading-snug text-ink-muted">{event.description}</p>}
      <SourceLink source={event.source} />
      <EventFacts event={event} />
      {event.image && <PhotoCredit image={event.image} as="p" />}
    </article>
  );
}
