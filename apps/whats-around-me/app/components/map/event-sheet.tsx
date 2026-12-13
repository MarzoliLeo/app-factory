import type { EventListing } from "../../models/event-listing";
import { useMessages } from "../../hooks/use-messages";
import { EventCard } from "../events/event-card/event-card";
import { CloseIcon } from "../icons";

type Props = {
  event: EventListing;
  saved: boolean;
  onClose: () => void;
};

/**
 * The panel that rises from the bottom of the map when a dot is tapped: the same card as the list, already open,
 * with the heart to save it and the directions button.
 */
export function EventSheet({ event, saved, onClose }: Props) {
  const t = useMessages();
  return (
    // Above the map's controls; the map credits (OpenStreetMap licence) stay visible under the panel.
    <div className="event-sheet absolute inset-x-2 bottom-18 z-10 grid max-h-[75%] gap-1 overflow-y-auto rounded-card bg-background p-2 shadow-lg">
      <button
        type="button"
        onClick={onClose}
        className="flex items-center justify-self-end gap-1 rounded-full px-3 py-1 text-sm font-semibold text-ink-muted transition-colors hover:text-ink"
      >
        <CloseIcon className="size-4" />
        {t.map.close}
      </button>
      <EventCard key={event.id} event={event} day={event.nextDay} index={0} saved={saved} showEnd={event.ongoing} open />
    </div>
  );
}
