import { useState } from "react";

import { photosOf, positiveFirst, type EventReview, type ReviewPhoto, type ReviewSummary as Summary, type Stars } from "../../models/event-review";
import { useMessages } from "../../hooks/use-messages";
import { ChoiceChip } from "../ui/choice-chip";
import { OwnReview } from "./own-review";
import { ReviewItem } from "./review-item";
import { ReviewPhotoButtons } from "./review-photo-buttons";
import { ReviewPhotoViewer } from "./review-photo-viewer";
import { ReviewSummary } from "./review-summary";

/** Up to here neither the order nor the choice of the stars makes a difference. */
const FEW = 3;

type Props = {
  summary: Summary;
  reviews: EventReview[];
  mine: EventReview | null;
  /** Null when theirs can no longer be changed. */
  onEdit: (() => void) | null;
};

/** The reviews as shops show them: the average and the bars, then all the photos, then one review after the other. */
export function ReviewList({ summary, reviews, mine, onEdit }: Props) {
  const t = useMessages().reviews;
  const [latestFirst, setLatestFirst] = useState(false);
  const [chosen, setChosen] = useState<Stars | null>(null);
  const [openAt, setOpenAt] = useState<number | null>(null);
  const many = reviews.length > FEW;
  const ordered = latestFirst ? reviews : positiveFirst(reviews);
  const shown = chosen === null ? ordered : ordered.filter(({ stars }) => stars === chosen);
  const photos = photosOf(mine ? [mine, ...ordered] : ordered);
  const open = ({ photo }: ReviewPhoto) => setOpenAt(photos.findIndex((one) => one.photo.key === photo.key));

  return (
    <>
      <ReviewSummary summary={summary} choices={new Set(many ? reviews.map(({ stars }) => stars) : [])} chosen={chosen} onChoose={setChosen} />
      {photos.length > 0 && (
        <div role="group" aria-labelledby="review-photos" className="grid grid-cols-[minmax(0,1fr)] gap-2.5 border-t border-separator pt-4">
          <h4 id="review-photos" className="font-bold">
            {t.photos.title}
          </h4>
          <ReviewPhotoButtons photos={photos} onOpen={open} className="size-28 sm:size-32" />
        </div>
      )}
      {mine && <OwnReview review={mine} onEdit={onEdit} onOpenPhoto={open} />}
      {many && (
        <div role="group" aria-label={t.order} className="flex flex-wrap gap-2 border-t border-separator pt-4">
          <ChoiceChip isSelected={!latestFirst} onChange={() => setLatestFirst(false)}>
            {t.positiveFirst}
          </ChoiceChip>
          <ChoiceChip isSelected={latestFirst} onChange={() => setLatestFirst(true)}>
            {t.latestFirst}
          </ChoiceChip>
        </div>
      )}
      {shown.length > 0 && (
        <div key={`${chosen}`} className={`animate-fade-in -my-1 divide-y divide-separator ${many ? "" : "border-t border-separator"}`}>
          {shown.map((review) => (
            <ReviewItem key={review.id} review={review} onOpenPhoto={open} />
          ))}
        </div>
      )}
      <ReviewPhotoViewer photos={photos} openAt={openAt} onClose={() => setOpenAt(null)} />
    </>
  );
}
