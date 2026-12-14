import type { EventListing } from "../../models/event-listing";
import { useMessages } from "../../hooks/use-messages";
import { EventActions } from "../events/event-card/event-actions";
import { EventCard } from "../events/event-card/event-card";
import { SaveButton } from "../saved/save-button";
import { CloseIcon } from "../icons";

type Props = {
  event: EventListing;
  saved: boolean;
  onClose: () => void;
};

/**
 * The panel that rises from the bottom of the map when a pin is tapped: the same card as the list, closed, so it is
 * seen whole at once (picture, date, title, distance), with Directions under it and the heart to save beside it,
 * away from the Close button.
 * Tapping the card opens its details, exactly as in the list.
 */
export function EventSheet({ event, saved, onClose }: Props) {
  const t = useMessages();
  return (
    // Above the map's controls; the map credits (OpenStreetMap licence) stay visible under the panel.
    <div className="event-sheet absolute inset-x-2 bottom-18 z-10 grid max-h-[calc(100%-5.5rem)] gap-2 overflow-y-auto rounded-card bg-background p-2 shadow-lg">
      <button
        type="button"
        onClick={onClose}
        className="flex items-center justify-self-end gap-1 rounded-full px-2 text-sm font-semibold text-ink-muted transition-colors hover:text-ink"
      >
        <CloseIcon className="size-4" />
        {t.map.close}
      </button>
      <EventCard key={event.id} event={event} day={event.nextDay} index={0} saved={saved} showEnd={event.ongoing} showSave={false} />
      <div className="flex gap-2">
        <EventActions event={event} className="flex-1" />
        <div className="rounded-control border border-line-strong bg-surface">
          <SaveButton event={event} day={event.nextDay} saved={saved} />
        </div>
      </div>
    </div>
  );
}
