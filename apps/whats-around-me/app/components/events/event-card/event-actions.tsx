import type { EventListing } from "../../../models/event-listing";
import { useMessages } from "../../../hooks/use-messages";
import { NavigateIcon } from "../../icons";

type Props = {
  event: EventListing;
  /** Extra layout classes, e.g. "flex-1" when the heart stands next to it. */
  className?: string;
};

/** Directions, at the bottom of an open card and under the card in the map panel. Saving is the heart on the card. */
export function EventActions({ event, className = "" }: Props) {
  const t = useMessages();
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${event.latitude},${event.longitude}`;

  return (
    <a
      href={directionsUrl}
      target="_blank"
      rel="noopener noreferrer"
      className={`flex items-center justify-center gap-1.5 rounded-control bg-accent py-2.5 text-sm font-bold text-on-accent transition-transform active:scale-[0.98] ${className}`}
    >
      <NavigateIcon className="size-4" />
      {t.directions}
    </a>
  );
}
