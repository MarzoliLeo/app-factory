import { memo } from "react";
import { Link } from "react-router";

import type { EventListing } from "../../../models/event-listing";
import { useEventLink } from "../../../hooks/use-open-event";
import { useMessages } from "../../../hooks/use-messages";
import { eventKind } from "../../../i18n/event-kind";
import { FeaturedStar } from "../../plans/featured-label";
import { SaveButton } from "../../saved/save-button";
import { DateSign } from "./date-sign";
import { besideSign, EventCover } from "./event-cover";
import { PinIcon } from "../../icons";
import { useDistanceText } from "./travel";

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
 * One event in the list: the picture with the date sign and the heart, then title, where it is, category and distance.
 * The whole card opens the event (EventDetails): the title's link covers it, and the heart sits above that link,
 * so tapping the heart saves without opening. An event for adults closed to this visitor has no heart, title or place.
 */
export const EventCard = memo(function EventCard({ event, day, index, saved, showEnd = false }: Props) {
  const t = useMessages();
  const distanceText = useDistanceText(event);
  const link = useEventLink(event.id);
  const place = [event.venueName, event.address].filter(Boolean).join(", ");

  return (
    <article className={`event-card relative content-start ${event.featured ? "gold-frame gold-glow rounded-card pb-3" : ""}`} style={{ "--index": index } as React.CSSProperties}>
      <EventCover event={event} sign={showEnd ? <DateSign day={event.lastDay} until /> : <DateSign day={day} />}>
        {event.featured && <FeaturedStar />}
        {!event.ageGate && (
          <div className="absolute top-1 right-1 z-10">
            <SaveButton event={event} day={day} saved={saved} onPhoto />
          </div>
        )}
      </EventCover>
      <div className={`grid min-h-16 min-w-0 content-start gap-1 ${besideSign} ${event.featured ? "pr-4" : ""}`}>
        <h3 className="text-lg leading-snug font-bold tracking-tight text-pretty">
          <Link {...link} className="after:absolute after:inset-0 after:rounded-card">
            {event.ageGate ? t.adults.title : event.title}
          </Link>
        </h3>
        {place && (
          <p className="flex min-w-0 items-center gap-1 text-sm font-medium text-foreground">
            <PinIcon className="size-3.5 shrink-0 text-accent-soft-foreground" />
            <span className="truncate">{place}</span>
          </p>
        )}
        <p className="text-sm text-muted">
          {event.ageGate ? t.category[event.category] : eventKind(event, t)}, {distanceText}
        </p>
      </div>
    </article>
  );
});
