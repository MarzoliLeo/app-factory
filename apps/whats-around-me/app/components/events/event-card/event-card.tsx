import { Link } from "react-router";

import type { EventListing } from "../../../models/event-listing";
import { useEventLink } from "../../../hooks/use-open-event";
import { useLocale, useMessages } from "../../../hooks/use-messages";
import { formatKm } from "../../../i18n/format";
import { SaveButton } from "../../saved/save-button";
import { DateSign } from "./date-sign";
import { besideSign, EventCover } from "./event-cover";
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
};

/**
 * One event in the list: the picture with the date sign and the heart, then title, category, distance and time.
 * The whole card opens the event (EventDetails): the title's link covers it, and the heart sits above that link,
 * so tapping the heart saves without opening.
 */
export function EventCard({ event, day, index, saved, showEnd = false }: Props) {
  const t = useMessages();
  const locale = useLocale();
  const travelText = useTravelText(event.travel);
  const link = useEventLink(event.id);

  return (
    <article className="event-card relative content-start" style={{ "--index": index } as React.CSSProperties}>
      <EventCover image={event.image} sign={showEnd ? <DateSign day={event.lastDay} until /> : <DateSign day={day} />}>
        <div className="absolute top-1 right-1 z-10">
          <SaveButton event={event} day={day} saved={saved} onPhoto />
        </div>
      </EventCover>
      <div className={`grid min-h-16 content-start gap-1 ${besideSign}`}>
        <h3 className="text-lg leading-snug font-bold tracking-tight text-pretty">
          <Link {...link} className="after:absolute after:inset-0 after:rounded-card">
            {event.title}
          </Link>
        </h3>
        <p className="text-sm text-muted">
          {t.category[event.category]}, {formatKm(event.distanceKm, locale)}, {travelText}
        </p>
      </div>
    </article>
  );
}
