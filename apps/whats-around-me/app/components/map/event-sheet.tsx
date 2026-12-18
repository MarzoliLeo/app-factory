import { CloseButton } from "@heroui/react";
import { Link } from "react-router";

import type { EventListing } from "../../models/event-listing";
import { useEventLink } from "../../hooks/use-open-event";
import { useLocale, useMessages } from "../../hooks/use-messages";
import { formatDay, formatWeekdayDay } from "../../i18n/format";
import { EventActions } from "../events/event-card/event-actions";
import { EventPhoto } from "../events/event-card/event-photo";
import { useDistanceText } from "../events/event-card/travel";
import { SaveButton } from "../saved/save-button";
import { MapPanel } from "./map-panel";

type Props = {
  event: EventListing;
  saved: boolean;
  onClose: () => void;
};

/**
 * The event of the tapped pin, in short: picture, title, day and distance, Directions and the heart.
 * Tapping the picture or the text opens the whole event (EventDetails), the same window as in the list.
 */
export function EventSheet({ event, saved, onClose }: Props) {
  const t = useMessages();
  const locale = useLocale();
  const distanceText = useDistanceText(event);
  const link = useEventLink(event.id);
  return (
    <MapPanel>
      <article key={event.id} className="sheet-card">
        <div className="relative">
          <EventPhoto image={event.image} className="h-28 w-full" />
          <div className="grid gap-1 px-3.5 pt-3">
            <h3 className="text-lg leading-snug font-bold tracking-tight text-pretty">
              <Link {...link} className="after:absolute after:inset-0">
                {event.title}
              </Link>
            </h3>
            <p className="text-sm leading-snug text-muted">
              <span className="block first-letter:uppercase">
                {event.ongoing ? `${t.until} ${formatDay(event.lastDay, locale)}` : formatWeekdayDay(event.nextDay, locale)}
              </span>
              <span className="block first-letter:uppercase">{distanceText}</span>
            </p>
          </div>
        </div>
        <div className="flex gap-2.5 p-3.5">
          <EventActions event={event} className="flex-1" />
          <SaveButton event={event} day={event.nextDay} saved={saved} />
        </div>
      </article>
      <CloseButton onPress={onClose} aria-label={t.map.close} className="absolute top-2.5 right-2.5 z-10 size-9 bg-white/95 text-[#171412]" />
    </MapPanel>
  );
}
