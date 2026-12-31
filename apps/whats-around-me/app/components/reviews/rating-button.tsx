import type { Ref } from "react";
import { Button } from "@heroui/react";

import type { ReviewSummary } from "../../models/event-review";
import { useLocale, useMessages } from "../../hooks/use-messages";
import { formatStars } from "../../i18n/format";
import { Stars } from "./stars";

type Props = {
  summary: ReviewSummary;
  onPress: () => void;
  ref: Ref<HTMLButtonElement>;
};

/**
 * The stars beside the kind of the event, as shops show them beside a product: a thin brown
 * border says that they can be tapped, and they open the reviews. The
 * five are filled as much as the average, with a part of the last one ("4.3"); empty, there are none yet.
 */
export function RatingButton({ summary: { count, average }, onPress, ref }: Props) {
  const t = useMessages().reviews;
  const locale = useLocale();
  const label = count === 0 ? t.noneYet : `${t.stars(formatStars(average, locale))}, ${t.count(count)}`;
  return (
    <Button ref={ref} variant="ghost" onPress={onPress} aria-label={label} aria-haspopup="dialog" className="rating-button animate-fade-in relative h-8 min-w-0 shrink-0 gap-1.5 rounded-full border border-accent px-2.5 text-sm font-normal text-accent-soft-foreground hover:bg-accent-soft [&_svg]:m-0">
      {count > 0 && <span className="font-bold text-foreground">{formatStars(average, locale)}</span>}
      <Stars value={average} className="size-3.5" />
      <span>({count})</span>
    </Button>
  );
}
