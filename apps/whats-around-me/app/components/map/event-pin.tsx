import type { EventListing } from "../../models/event-listing";
import { EventPhoto } from "../events/event-card/event-photo";

type Props = {
  event: EventListing;
  selected: boolean;
  onSelect: () => void;
};

/**
 * One event on the map: its picture in a round frame with a small point underneath, touching the exact spot.
 * Events without a picture show the same placeholder icon as the list. The chosen one grows and gets a coloured ring.
 * The picture is the same file the list shows, so the browser usually has it already.
 */
export function EventPin({ event, selected, onSelect }: Props) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={event.title}
      aria-pressed={selected}
      data-selected={selected}
      className="event-pin group grid cursor-pointer justify-items-center"
    >
      <span className="event-pin-frame relative z-[1] grid size-11 place-items-center rounded-full border-[3px] border-surface bg-surface shadow-md transition-[transform,border-color] group-data-[selected=true]:scale-125 group-data-[selected=true]:border-accent">
        <EventPhoto image={event.image} className="size-full rounded-full" />
      </span>
      <span className="-mt-1 size-2.5 rotate-45 bg-surface shadow-sm group-data-[selected=true]:bg-accent" />
    </button>
  );
}
