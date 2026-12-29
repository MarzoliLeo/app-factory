import type { EventOutline } from "../../models/event-listing";
import { useMessages } from "../../hooks/use-messages";
import { VeiledPhoto } from "../events/age-gate/veiled-photo";
import { PinStar } from "../plans/featured-label";

type Props = {
  /** The group's events, the featured ones first, then the nearest: the first one's picture is shown. */
  events: EventOutline[];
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
 * they share one spot). With a featured event inside, the picture is its own, with the golden frame and the star.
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
      <span className={`relative grid ${first.featured ? "size-15" : "size-11"} place-items-center transition-transform group-data-[selected=true]:scale-125`}>
        {BEHIND.slice(0, rest.length)
          .reverse()
          .map((place) => (
            <span key={place} className={`absolute inset-0 rounded-full border border-border-strong bg-surface shadow-sm ${place}`} />
          ))}
        <span
          className={`relative grid size-full place-items-center rounded-full bg-surface transition-colors ${
            first.featured ? "gold-frame gold-glow p-1" : "border-[3px] border-surface shadow-md group-data-[selected=true]:border-accent"
          }`}
        >
          <VeiledPhoto event={first} className="size-full rounded-full" markClass="text-xs" />
          {first.featured && <PinStar side="left" />}
        </span>
        <span className="absolute -top-1.5 -right-3 z-[3] grid h-5.5 min-w-5.5 place-items-center rounded-full border-2 border-surface bg-accent px-1 text-xs leading-none font-extrabold text-accent-foreground tabular-nums shadow-sm">
          {events.length}
        </span>
      </span>
      <span className={`-mt-1 size-2.5 rotate-45 shadow-sm ${first.featured ? "bg-(--gold)" : "bg-surface group-data-[selected=true]:bg-accent"}`} />
    </button>
  );
}
