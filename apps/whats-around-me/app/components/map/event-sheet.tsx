import { CloseButton } from "@heroui/react";
import { Link } from "react-router";

import type { EventListing } from "../../models/event-listing";
import { useEventLink } from "../../hooks/use-open-event";
import { useLocale, useMessages } from "../../hooks/use-messages";
import { eventKind } from "../../i18n/event-kind";
import { formatDay, formatWeekdayDay } from "../../i18n/format";
import { EventActions } from "../events/event-card/event-actions";
import { EventPhoto } from "../events/event-card/event-photo";
import { ChevronRightIcon } from "../icons";
import { useDistanceText } from "../events/event-card/travel";
import { SaveButton } from "../saved/save-button";
import { MapPanel } from "./map-panel";

type Props = {
  event: EventListing;
  saved: boolean;
  onClose: () => void;
};

/**
 * On a phone, the event of the tapped pin in short: picture, title, day and distance, its other details blurred,
 * Directions and the heart. Tapping the picture or the text opens the whole event (EventDetails), as in the list.
 * On a computer there is room for the whole event at once: the map page opens it directly.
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
          <EventPhoto image={event.image} className="h-28 w-full" noteAt="right-0.5 bottom-0.5" />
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
            <DetailsTeaser event={event} />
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

/**
 * The rest of the event fading out, more blurred line by line, then "Tocca per vedere tutti i dettagli": you can tell
 * there is more, and that the card opens. The lines are real (place, times, category), so what opens is what was
 * promised. Nothing here catches the tap: it goes to the title's link, which covers the whole card.
 */
function DetailsTeaser({ event }: { event: EventListing }) {
  const t = useMessages();
  const lines = [[event.venueName, event.address].filter(Boolean).join(", "), event.openingHours, eventKind(event, t)].filter(Boolean);
  return (
    <div className="pointer-events-none grid gap-1">
      <div aria-hidden="true" className="details-fade relative grid gap-0.5 text-sm leading-snug text-muted select-none">
        {lines.map((line) => (
          <span key={line} className="truncate first-letter:uppercase">
            {line}
          </span>
        ))}
      </div>
      <span className="flex items-center gap-0.5 text-sm font-semibold text-accent-soft-foreground">
        {t.map.allDetails}
        <ChevronRightIcon className="size-4" />
      </span>
    </div>
  );
}
