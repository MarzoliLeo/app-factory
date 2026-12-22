import type { EventListing } from "../../models/event-listing";
import { useMessages } from "../../hooks/use-messages";
import { VeiledPhoto } from "../events/age-gate/veiled-photo";

type Props = {
  /** The group's events, nearest first: the first one's picture is shown. */
  events: EventListing[];
  /** They share one spot: tapping lists them instead of zooming in. */
  samePlace: boolean;
  /** Whether the event open in the panel is one of them. */
  selected: boolean;
  onOpen: () => void;
};

/** The edges of the stack behind the picture: each a little further right and smaller, like a pile of cards. */
const BEHIND = ["translate-x-1.5 scale-[0.94]", "translate-x-3 scale-[0.88]"];

/**
 * Several events too close to be told apart at this zoom: one pin like the others (the nearest event's picture)
 * with the edges of a pile behind it, and the number of events in a badge. Only one picture is shown, so the pin
 * stays as clean as a single one. Tapping it zooms in until they separate (or lists them, when
 * they share one spot).
 */
export function EventGroupPin({ events, samePlace, selected, onOpen }: Props) {
  const t = useMessages();
  const [first, ...rest] = events;
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-label={samePlace ? t.map.samePlace(events.length) : t.map.groupLabel(events.length)}
      data-selected={selected}
      className="event-pin group grid cursor-pointer justify-items-center"
    >
      <span className="relative grid size-11 place-items-center transition-transform group-data-[selected=true]:scale-125">
        {BEHIND.slice(0, rest.length)
          .reverse()
          .map((place) => (
            <span key={place} className={`absolute inset-0 rounded-full border border-border-strong bg-surface shadow-sm ${place}`} />
          ))}
        <span className="relative grid size-full place-items-center rounded-full border-[3px] border-surface bg-surface shadow-md transition-colors group-data-[selected=true]:border-accent">
          <VeiledPhoto event={first} className="size-full rounded-full" markClass="text-xs" />
        </span>
        <span className="absolute -top-1.5 -right-3 grid h-5.5 min-w-5.5 place-items-center rounded-full border-2 border-surface bg-accent px-1 text-xs leading-none font-extrabold text-accent-foreground tabular-nums shadow-sm">
          {events.length}
        </span>
      </span>
      <span className="-mt-1 size-2.5 rotate-45 bg-surface shadow-sm group-data-[selected=true]:bg-accent" />
    </button>
  );
}
