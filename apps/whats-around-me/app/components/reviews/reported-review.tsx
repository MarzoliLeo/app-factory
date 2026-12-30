import { Button } from "@heroui/react";
import { Form } from "react-router";

import { useMessages } from "../../hooks/use-messages";
import type { ReviewRow } from "../../services/reviews/review-repository";
import { Stars } from "./stars";

/** A review someone reported, for the reviewer: it stays, or goes. */
export function ReportedReview({ review }: { review: ReviewRow }) {
  const t = useMessages().reviews.check;
  return (
    <article className="grid gap-2 py-5">
      <h3 className="leading-snug font-bold">{review.eventTitle}</h3>
      <p className="flex flex-wrap items-center gap-2 text-sm text-muted">
        <Stars value={review.stars} />
        {review.authorName}
      </p>
      {review.text && <p className="text-sm break-words whitespace-pre-line">{review.text}</p>}
      <Form method="post" className="flex gap-2 pt-1">
        <input type="hidden" name="id" value={review.id} />
        <Button type="submit" name="intent" value="keepReview">
          {t.keep}
        </Button>
        <Button type="submit" name="intent" value="removeReview" variant="danger">
          {t.remove}
        </Button>
      </Form>
    </article>
  );
}
