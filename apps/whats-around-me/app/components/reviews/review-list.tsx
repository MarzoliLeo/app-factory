import { useState } from "react";

import { positiveFirst, type EventReview } from "../../models/event-review";
import { useMessages } from "../../hooks/use-messages";
import { ChoiceChip } from "../ui/choice-chip";
import { ReviewItem } from "./review-item";

/** Up to here the order makes no difference worth a choice. */
const FEW = 3;

/** What the others wrote, in the order the visitor prefers. */
export function ReviewList({ reviews }: { reviews: EventReview[] }) {
  const t = useMessages().reviews;
  const [latestFirst, setLatestFirst] = useState(false);
  return (
    <>
      {reviews.length > FEW && (
        <div role="group" aria-label={t.order} className="flex gap-2">
          <ChoiceChip isSelected={!latestFirst} onChange={() => setLatestFirst(false)}>
            {t.positiveFirst}
          </ChoiceChip>
          <ChoiceChip isSelected={latestFirst} onChange={() => setLatestFirst(true)}>
            {t.latestFirst}
          </ChoiceChip>
        </div>
      )}
      <div className="-my-1 divide-y divide-separator">
        {(latestFirst ? reviews : positiveFirst(reviews)).map((review) => (
          <ReviewItem key={review.id} review={review} />
        ))}
      </div>
    </>
  );
}
