import { useLocale, useMessages } from "../../hooks/use-messages";
import { formatDayRange } from "../../i18n/format";
import type { DayRange } from "../../models/day-range";
import { CalendarIcon, CloseIcon } from "../icons";

type Props = {
  range: DayRange;
  onEdit: () => void;
  onRemove: () => void;
};

/** Under the bar, the chosen dates: tap to change them, × to go back to any date. */
export function DateRangeChip({ range, onEdit, onRemove }: Props) {
  const t = useMessages();
  const locale = useLocale();

  return (
    <div className="animate-fade-in flex items-center gap-1 justify-self-start rounded-full bg-accent-soft py-1 pr-1 pl-3 text-sm font-bold text-accent-ink">
      <button type="button" onClick={onEdit} className="flex items-center gap-1.5">
        <CalendarIcon className="size-4" />
        {formatDayRange(range.from, range.to, locale)}
      </button>
      <button
        type="button"
        onClick={onRemove}
        aria-label={t.dates.remove}
        className="grid size-6 place-items-center rounded-full transition-colors hover:bg-surface"
      >
        <CloseIcon className="size-3.5" />
      </button>
    </div>
  );
}
