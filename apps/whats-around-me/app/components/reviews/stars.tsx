import { STARS } from "../../models/event-review";
import { useLocale, useMessages } from "../../hooks/use-messages";
import { formatStars } from "../../i18n/format";
import { StarIcon } from "../icons";

/** One to five stars, a part of one included ("4.6"). Brown: gold belongs to Pro. */
export function Stars({ value, className = "size-4" }: { value: number; className?: string }) {
  const t = useMessages().reviews;
  const locale = useLocale();
  const row = STARS.map((star) => <StarIcon key={star} className={`shrink-0 fill-current ${className}`} />);
  return (
    <span role="img" aria-label={t.stars(formatStars(value, locale))} className="relative inline-flex w-fit text-border-strong">
      {row}
      <span className="absolute inset-y-0 left-0 flex overflow-hidden text-accent-soft-foreground" style={{ width: `${(value / STARS.length) * 100}%` }}>
        {row}
      </span>
    </span>
  );
}
