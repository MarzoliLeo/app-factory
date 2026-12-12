import type { EventListing } from "../../../models/event-listing";
import { useMessages } from "../../../hooks/use-messages";
import { NavigateIcon } from "../../icons";

type Props = { event: EventListing };

/** Directions, at the bottom of an open card. Saving is the heart on the card; the event's page is under its title. */
export function EventActions({ event }: Props) {
  const t = useMessages();
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${event.latitude},${event.longitude}`;

  return (
    <a
      href={directionsUrl}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center justify-center gap-1.5 rounded-control bg-accent py-2.5 text-sm font-bold text-on-accent transition-transform active:scale-[0.98]"
    >
      <NavigateIcon className="size-4" />
      {t.directions}
    </a>
  );
}
