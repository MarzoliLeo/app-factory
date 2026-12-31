import { Button } from "@heroui/react";
import { useFetcher, useLocation, useNavigate } from "react-router";

import type { EventReview } from "../../models/event-review";
import { useLocale, useMessages, useSignedIn } from "../../hooks/use-messages";
import { formatMonth } from "../../i18n/format";
import { ExpandableText } from "../events/event-details/expandable-text";
import { FlagIcon } from "../icons";
import { Stars } from "./stars";

type Props = {
  review: EventReview;
  /** For the visitor's own one, instead of the flag. */
  actions?: React.ReactNode;
};

export function ReviewItem({ review, actions }: Props) {
  const t = useMessages().reviews;
  const locale = useLocale();
  return (
    <article className="grid gap-1.5 py-4">
      <div className="flex min-h-9 items-center gap-2.5">
        <div className="grid min-w-0 flex-1 gap-1">
          <p className="truncate text-[0.9375rem] leading-tight font-semibold">
            {review.authorName}
            {actions && <span className="font-normal text-muted"> ({t.yours.toLowerCase()})</span>}
          </p>
          <p className="flex items-center gap-2 text-sm leading-none text-muted">
            <Stars value={review.stars} className="size-3.5" />
            <span className="whitespace-nowrap">{formatMonth(review.day, locale)}</span>
          </p>
        </div>
        {actions ?? <ReportButton review={review} />}
      </div>
      {review.text && <ExpandableText text={review.text} />}
    </article>
  );
}

/** Tells the reviewer. The review stays until they have read it: a report alone never hides an opinion. */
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
    <Button isIconOnly variant="ghost" aria-label={t.report(review.authorName)} isPending={fetcher.state !== "idle"} onPress={report} className="size-11 min-w-11 text-muted">
      <FlagIcon className="size-4" />
    </Button>
  );
}
