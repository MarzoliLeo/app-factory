import type { EventReview } from "../../models/event-review";
import { useLocale, useMessages } from "../../hooks/use-messages";
import { formatMonth } from "../../i18n/format";
import { AuthorAvatar } from "./author-avatar";
import { Stars } from "./stars";

type Props = {
  review: EventReview;
  isMine?: boolean;
  /** What can be done with it, on the right. */
  children?: React.ReactNode;
};

/** Who wrote a review, how many stars and when. */
export function ReviewByline({ review, isMine = false, children }: Props) {
  const t = useMessages().reviews;
  const locale = useLocale();
  const { name, initials } = t.nickname(review.author);
  return (
    <div className="flex items-center gap-3">
      <AuthorAvatar author={review.author} initials={initials} />
      <div className="grid min-w-0 flex-1 gap-1">
        <p className="truncate text-[0.9375rem] leading-tight font-semibold">
          {name}
          {isMine && <span className="font-normal text-muted"> ({t.yours.toLowerCase()})</span>}
        </p>
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm leading-none text-muted">
          <Stars value={review.stars} className="size-4" />
          <span className="whitespace-nowrap">{formatMonth(review.day, locale)}</span>
        </p>
      </div>
      {children}
    </div>
  );
}
