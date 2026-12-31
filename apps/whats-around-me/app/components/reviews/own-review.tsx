import { Button } from "@heroui/react";
import { useFetcher } from "react-router";

import type { EventReview } from "../../models/event-review";
import { useMessages } from "../../hooks/use-messages";
import { ReviewItem } from "./review-item";

/** The one the visitor wrote, with what can be done with it. */
export function OwnReview({ review, onEdit }: { review: EventReview; onEdit: (() => void) | null }) {
  const t = useMessages().reviews;
  const remover = useFetcher();
  return (
    <div className="rounded-card bg-surface-secondary px-4">
      <ReviewItem
        review={review}
        actions={
          <span className="flex shrink-0">
            {onEdit && (
              <Button size="sm" variant="ghost" className="px-2" onPress={onEdit}>
                {t.edit}
              </Button>
            )}
            <Button size="sm" variant="ghost" className="px-2" isPending={remover.state !== "idle"} onPress={() => remover.submit({ intent: "delete", id: review.id }, { method: "post", action: "/event-reviews" })}>
              {t.remove}
            </Button>
          </span>
        }
      />
    </div>
  );
}
