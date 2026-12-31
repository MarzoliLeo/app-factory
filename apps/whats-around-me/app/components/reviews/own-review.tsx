import { Button } from "@heroui/react";
import { useFetcher } from "react-router";

import type { EventReview, ReviewPhoto } from "../../models/event-review";
import { useMessages } from "../../hooks/use-messages";
import { ReviewItem } from "./review-item";

type Props = { review: EventReview; onEdit: (() => void) | null; onOpenPhoto: (photo: ReviewPhoto) => void };

/** The one the visitor wrote, with what can be done with it. */
export function OwnReview({ review, onEdit, onOpenPhoto }: Props) {
  const t = useMessages().reviews;
  const remover = useFetcher();
  return (
    <div className="rounded-card bg-surface-secondary px-4">
      <ReviewItem
        review={review}
        onOpenPhoto={onOpenPhoto}
        actions={
          <div className="-mx-2 -my-1.5 flex gap-1">
            {onEdit && (
              <Button size="sm" variant="ghost" className="px-2 text-accent-soft-foreground" onPress={onEdit}>
                {t.edit}
              </Button>
            )}
            <Button size="sm" variant="ghost" className="px-2 text-accent-soft-foreground" isPending={remover.state !== "idle"} onPress={() => remover.submit({ intent: "delete", id: review.id }, { method: "post", action: "/event-reviews" })}>
              {t.remove}
            </Button>
          </div>
        }
      />
    </div>
  );
}
