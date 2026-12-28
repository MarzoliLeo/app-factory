import type { EventImage } from "../../../models/event";
import { EventPhoto } from "../event-card/event-photo";

/** Used when the source does not say how large its photo is. */
const USUAL_SHAPE = 3 / 2;

/** A photo in its own shape, as wide as the window, with nothing cut off or covered; a tall one gets space at its sides. */
export function WholePhoto({ image }: { image: EventImage }) {
  const shape = image.width && image.height ? image.width / image.height : USUAL_SHAPE;
  return (
    <div className="whole-photo max-h-[60dvh] w-full" style={{ aspectRatio: shape }}>
      <EventPhoto image={image} className="size-full" />
    </div>
  );
}
