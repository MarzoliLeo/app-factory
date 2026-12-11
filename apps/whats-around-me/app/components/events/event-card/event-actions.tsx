import type { EventListing } from "../../../models/event-listing";
import { useMessages } from "../../../hooks/use-messages";
import { ExternalIcon, NavigateIcon } from "../../icons";
import { SaveButton } from "../../saved/save-button";

type Props = {
  event: EventListing;
  /** The day on the card's date sign. */
  day: string;
  saved: boolean;
};

/** Directions, save, and the link to the event's own page. Licence credits are in the Sources panel. */
export function EventActions({ event, day, saved }: Props) {
  const t = useMessages();
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${event.latitude},${event.longitude}`;
  const sourceHost = new URL(event.source.url).hostname.replace(/^www\./, "");

  return (
    <>
      <div className="flex gap-2">
        <a
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex flex-1 items-center justify-center gap-1.5 rounded-control bg-accent py-2.5 text-sm font-bold text-on-accent transition-transform active:scale-[0.98]"
        >
          <NavigateIcon className="size-4" />
          {t.directions}
        </a>
        <SaveButton event={event} day={day} saved={saved} />
      </div>

      <a
        href={event.source.url}
        target="_blank"
        rel="noopener noreferrer"
        className="flex items-center gap-1.5 text-sm font-semibold text-accent-ink underline underline-offset-4"
      >
        {t.sourcePage}: {sourceHost}
        <ExternalIcon className="size-3.5" />
      </a>
    </>
  );
}
