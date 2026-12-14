import type { EventListing } from "../../models/event-listing";
import { useMessages } from "../../hooks/use-messages";
import { EventActions } from "../events/event-card/event-actions";
import { SaveButton } from "../saved/save-button";
import { CloseIcon } from "../icons";
import { EventSheetCard } from "./event-sheet-card";

type Props = {
  event: EventListing;
  saved: boolean;
  onClose: () => void;
};

/**
 * The panel that rises from the bottom of the map when a pin is tapped, in three rows:
 * Close on top, the whole event in the middle (it scrolls when the text is long), and Directions with the heart to
 * save at the bottom, always in reach and away from Close.
 */
export function EventSheet({ event, saved, onClose }: Props) {
  const t = useMessages();
  return (
    // Above the map's controls; the map credits (OpenStreetMap licence) stay visible under the panel.
    <div className="event-sheet absolute inset-x-2 bottom-18 z-10 grid max-h-[calc(100%-5.5rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-2 rounded-card bg-background p-2 shadow-lg">
      <button
        type="button"
        onClick={onClose}
        className="flex items-center justify-self-end gap-1 rounded-full px-2 text-sm font-semibold text-ink-muted transition-colors hover:text-ink"
      >
        <CloseIcon className="size-4" />
        {t.map.close}
      </button>
      <div className="min-h-0 overflow-y-auto overscroll-contain rounded-card [scrollbar-width:thin]">
        <EventSheetCard key={event.id} event={event} />
      </div>
      <div className="flex gap-2">
        <EventActions event={event} className="flex-1" />
        <div className="rounded-control border border-line-strong bg-surface">
          <SaveButton event={event} day={event.nextDay} saved={saved} />
        </div>
      </div>
    </div>
  );
}
