import { STARS } from "../../models/event-review";
import { useLocale, useMessages } from "../../hooks/use-messages";
import { formatStars } from "../../i18n/format";
import { ReviewStar } from "./review-star";

/** One to five golden stars, a part of one included ("4.6"). */
export function Stars({ value, className = "size-4" }: { value: number; className?: string }) {
  const t = useMessages().reviews;
  const locale = useLocale();
  const row = (lit: boolean) => STARS.map((star) => <ReviewStar key={star} lit={lit} className={`shrink-0 ${className}`} />);
  return (
    <span role="img" aria-label={t.stars(formatStars(value, locale))} className="star-row relative inline-flex w-fit">
      {row(false)}
      <span className="absolute inset-y-0 left-0 flex overflow-hidden" style={{ width: `${(value / STARS.length) * 100}%` }}>
        {row(true)}
      </span>
    </span>
  );
}
