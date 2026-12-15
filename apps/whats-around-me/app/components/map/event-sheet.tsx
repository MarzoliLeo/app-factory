import { CloseButton } from "@heroui/react";

import type { EventListing } from "../../models/event-listing";
import { useMessages } from "../../hooks/use-messages";
import { EventActions } from "../events/event-card/event-actions";
import { SaveButton } from "../saved/save-button";
import { EventSheetCard } from "./event-sheet-card";

type Props = {
  event: EventListing;
  saved: boolean;
  onClose: () => void;
};

/**
 * The panel that rises from the bottom of the map when a pin is tapped: the whole event (it scrolls when the text is
 * long), and Directions with the heart to save at the bottom, always in reach. Close is the X in the top corner.
 * Not a HeroUI Sheet: a sheet covers the page with a backdrop, and here the map must stay visible and movable.
 */
export function EventSheet({ event, saved, onClose }: Props) {
  const t = useMessages();
  return (
    // Above the map's controls; the map credits (OpenStreetMap licence) stay visible under the panel.
    <div className="event-sheet absolute inset-x-2 bottom-12 z-10 grid max-h-[calc(100%-4.5rem)] grid-rows-[minmax(0,1fr)_auto] gap-3 rounded-[1.25rem] bg-overlay p-3 shadow-overlay">
      <CloseButton onPress={onClose} aria-label={t.map.close} className="absolute top-3 right-3 z-10" />
      <div className="min-h-0 overflow-y-auto overscroll-contain [scrollbar-width:thin]">
        <EventSheetCard key={event.id} event={event} />
      </div>
      <div className="flex gap-2">
        <EventActions event={event} className="flex-1" />
        <SaveButton event={event} day={event.nextDay} saved={saved} />
      </div>
    </div>
  );
}
