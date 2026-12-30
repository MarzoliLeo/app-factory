// Which picture an event shows (docs/event-images.md).

import type { EventImage, EventOrganiser } from "./event";
import { ILLUSTRATIONS, illustrationImage } from "./illustration";
import { keptPicture } from "./source-picture";

/** What the event table knows of an event's pictures. */
export interface EventPictures {
  organiser: EventOrganiser | null;
  image: EventImage | null;
  illustration: string | null;
}

/**
 * The event's own picture first: the organiser's, or the source's when we keep a copy of it. Otherwise one of our
 * abstract images. A photo that is only on the source's server is never shown: we have no permission for it.
 */
export function coverOf({ organiser, image, illustration }: EventPictures): EventImage | null {
  const own = organiser ? image : keptPicture(image);
  if (own) return own;
  return ILLUSTRATIONS.has(illustration) ? illustrationImage(illustration) : null;
}

/** The event's other photos, by the same rule. Our abstract images are always alone. */
export function morePhotosOf({ organiser, image, moreImages }: Pick<EventPictures, "organiser" | "image"> & { moreImages: EventImage[] }): EventImage[] {
  if (organiser) return moreImages;
  return keptPicture(image) ? moreImages.flatMap((photo) => keptPicture(photo) ?? []) : [];
}
