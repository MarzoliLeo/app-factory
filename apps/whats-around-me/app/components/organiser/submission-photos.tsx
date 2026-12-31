import { submissionImage, type Submission } from "../../models/event-submission";
import type { EventImage } from "../../models/event";
import { EventPhoto } from "../events/event-card/event-photo";
import { PhotoGallery } from "../events/event-details/photo-gallery";
import { WholePhoto } from "../events/event-details/whole-photo";

type Props = {
  submission: Submission;
  /** The abstract image it shows when it has no picture. */
  cover: EventImage | null;
  className: string;
};

/** The pictures of an event as everybody will see them, in the room of one: swiped, or with the arrows. A tap shows one whole. */
export function SubmissionPhotos({ submission: { pictures }, cover, className }: Props) {
  const photos = pictures.map((picture) => submissionImage(picture));
  if (photos.length > 1) return <PhotoGallery photos={photos} className={className} />;
  if (photos.length === 1) return <WholePhoto image={photos[0]} className={className} />;
  return <EventPhoto image={cover} className={className} noteAt="right-3 bottom-3" />;
}
