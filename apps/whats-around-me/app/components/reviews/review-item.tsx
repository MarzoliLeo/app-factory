import { Button } from "@heroui/react";
import { useFetcher, useLocation, useNavigate } from "react-router";

import { photosOf, type EventReview, type ReviewPhoto } from "../../models/event-review";
import { useMessages, useSignedIn } from "../../hooks/use-messages";
import { ExpandableText } from "../events/event-details/expandable-text";
import { FlagIcon } from "../icons";
import { ReviewByline } from "./review-byline";
import { ReviewPhotoButtons } from "./review-photo-buttons";

type Props = {
  review: EventReview;
  onOpenPhoto: (photo: ReviewPhoto) => void;
  /** For the visitor's own one, at the end, instead of the flag. */
  actions?: React.ReactNode;
};

export function ReviewItem({ review, onOpenPhoto, actions }: Props) {
  return (
    <article className="grid grid-cols-[minmax(0,1fr)] gap-3 py-5">
      <ReviewByline review={review} isMine={actions !== undefined}>
        {!actions && <ReportButton review={review} />}
      </ReviewByline>
      {review.text && <ExpandableText text={review.text} />}
      {review.photos.length > 0 && <ReviewPhotoButtons photos={photosOf([review])} onOpen={onOpenPhoto} className="size-20" />}
      {actions}
    </article>
  );
}

/** Tells the reviewer. The review stays until they have read it, only its photos wait: a report alone never hides an opinion. */
function ReportButton({ review }: { review: EventReview }) {
  const t = useMessages().reviews;
  const signedIn = useSignedIn();
  const location = useLocation();
  const navigate = useNavigate();
  const fetcher = useFetcher<{ done: boolean }>();
  if (fetcher.data?.done) {
    return (
      <span role="status" className="animate-fade-in text-xs text-muted">
        {t.reported}
      </span>
    );
  }
  const report = () =>
    signedIn
      ? fetcher.submit({ intent: "report", id: review.id }, { method: "post", action: "/event-reviews" })
      : navigate(`/sign-in?redirectTo=${encodeURIComponent(location.pathname + location.search)}`);
  return (
    <Button isIconOnly variant="ghost" aria-label={t.report(t.nickname(review.author).name)} isPending={fetcher.state !== "idle"} onPress={report} className="size-11 min-w-11 text-muted">
      <FlagIcon className="size-4" />
    </Button>
  );
}
