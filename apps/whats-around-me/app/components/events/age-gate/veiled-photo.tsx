import type { EventListing } from "../../../models/event-listing";
import { EventPhoto } from "../event-card/event-photo";

type Props = {
  event: Pick<EventListing, "image" | "ageGate">;
  /** Size and shape of the frame, as for EventPhoto. */
  className: string;
  /** Where the "i" of our generated images stands: see EventPhoto. */
  noteAt?: string;
  /** Size of the "18+", for the small frames (map pins). */
  markClass?: string;
};

/** The event's picture; when the event is closed to this visitor (18+), a blurred image of its type with "18+" on it. */
export function VeiledPhoto({ event, className, noteAt, markClass = "text-2xl" }: Props) {
  if (!event.ageGate) return <EventPhoto image={event.image} className={className} noteAt={noteAt} />;
  return (
    <div className={`relative overflow-hidden ${className}`}>
      <EventPhoto image={event.image} className="size-full scale-125 blur-lg" />
      <span aria-hidden className={`absolute inset-0 grid place-items-center bg-black/45 font-extrabold text-white ${markClass}`}>
        18+
      </span>
    </div>
  );
}
