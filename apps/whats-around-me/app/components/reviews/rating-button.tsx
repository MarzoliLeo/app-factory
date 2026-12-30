import type { Ref } from "react";
import { Button } from "@heroui/react";

import type { ReviewSummary } from "../../models/event-review";
import { useLocale, useMessages } from "../../hooks/use-messages";
import { formatStars } from "../../i18n/format";
import { ReviewStar } from "./review-star";
import { Stars } from "./stars";

type Props = {
  summary: ReviewSummary;
  onPress: () => void;
  ref: Ref<HTMLButtonElement>;
};

/**
 * The stars beside the kind of the event, as shops show them beside a product: tapped, they open the reviews. Five empty
 * ones say that there are none; with one or two there is one star and their number, because they are not an average yet.
 */
export function RatingButton({ summary: { count, average }, onPress, ref }: Props) {
  const t = useMessages().reviews;
  const locale = useLocale();
  const label = count === 0 ? t.noneYet : [average !== null && t.stars(formatStars(average, locale)), t.count(count)].filter(Boolean).join(", ");
  return (
    <Button ref={ref} variant="ghost" onPress={onPress} aria-label={label} aria-haspopup="dialog" className="animate-fade-in -my-3 -mr-2 h-11 min-w-0 shrink-0 gap-1.5 px-2 text-sm font-normal text-muted [&_svg]:m-0">
      {average !== null && <span className="font-bold text-foreground">{formatStars(average, locale)}</span>}
      {average === null && count > 0 ? <ReviewStar lit className="size-4" /> : <Stars value={average ?? 0} className="size-4" />}
      <span>({count})</span>
    </Button>
  );
}
