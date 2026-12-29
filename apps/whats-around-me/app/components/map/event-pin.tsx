import type { EventOutline } from "../../models/event-listing";
import { useMessages } from "../../hooks/use-messages";
import { VeiledPhoto } from "../events/age-gate/veiled-photo";
import { PinStar } from "../plans/featured-label";

type Props = {
  event: EventOutline;
  selected: boolean;
  onSelect: () => void;
};

/**
 * One event on the map: its picture in a round frame with a small point underneath, touching the exact spot.
 * Events without a picture show the same placeholder icon as the list. The chosen one grows and gets a coloured ring.
 * A featured one is larger, in a shining golden frame with the star.
 * The picture is the same file the list shows, so the browser usually has it already.
 */
export function EventPin({ event, selected, onSelect }: Props) {
  const t = useMessages();
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={event.ageGate ? t.adults.title : event.featured ? `${event.title}, ${t.plans.featured.label}` : event.title}
      aria-pressed={selected}
      data-selected={selected}
      className="event-pin group grid cursor-pointer justify-items-center"
    >
      <span
        className={`event-pin-frame relative z-[1] grid place-items-center rounded-full bg-surface transition-[transform,border-color] ${
          event.featured
            ? "gold-frame gold-glow size-15 p-1 group-data-[selected=true]:scale-115"
            : "size-11 border-[3px] border-surface shadow-md group-data-[selected=true]:scale-125 group-data-[selected=true]:border-accent"
        }`}
      >
        <VeiledPhoto event={event} className="size-full rounded-full" markClass="text-xs" />
        {event.featured && <PinStar side="right" />}
      </span>
      <span className={`-mt-1 size-2.5 rotate-45 shadow-sm ${event.featured ? "bg-(--gold)" : "bg-surface group-data-[selected=true]:bg-accent"}`} />
    </button>
  );
}
