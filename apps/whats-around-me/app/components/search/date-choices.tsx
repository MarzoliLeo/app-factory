import { useMessages } from "../../hooks/use-messages";
import { useToday } from "../../hooks/use-today";
import type { DayRange } from "../../models/day-range";
import { ChoiceChip, chipRow } from "../ui/choice-chip";
import { presetRange, type DatePreset } from "./date-presets";
import { DateRangePopover } from "./date-range-popover";

type Props = {
  current: DayRange | null;
  /** A range to search, or null for "any date" (the default two months). */
  onApply: (range: DayRange | null) => void;
  /** Larger and centred on a computer, under the search bar that stands alone on the page. */
  large?: boolean;
};

const LARGE = "md:justify-center md:gap-3 md:[&_button]:h-12 md:[&_button]:px-5 md:[&_button]:text-lg md:[&_svg]:size-6";

const QUICK: DatePreset[] = ["today", "weekend"];

/** "When?", under the search bar: the usual answers one tap away, and the calendar for any other dates. */
export function DateChoices({ current, onApply, large = false }: Props) {
  const t = useMessages();
  const today = useToday();
  // On a Sunday "today" and "weekend" are the same day: only the first one is marked.
  const chosen = QUICK.find((preset) => sameRange(presetRange(preset, today), current)) ?? null;

  return (
    <div role="group" aria-label={t.dates.title} className={`${chipRow} ${large ? LARGE : ""}`}>
      <ChoiceChip isSelected={current === null} onChange={() => onApply(null)}>
        {t.dates.anyDate}
      </ChoiceChip>
      {QUICK.map((preset) => (
        <ChoiceChip key={preset} isSelected={chosen === preset} onChange={() => onApply(presetRange(preset, today))}>
          {t.dates[preset]}
        </ChoiceChip>
      ))}
      <div className={`ml-auto shrink-0 ${large ? "md:ml-0" : ""}`}>
        <DateRangePopover current={current} onApply={onApply} look={current && !chosen ? "chosen" : "plain"} />
      </div>
    </div>
  );
}

function sameRange(a: DayRange, b: DayRange | null): boolean {
  return b !== null && a.from === b.from && a.to === b.to;
}
