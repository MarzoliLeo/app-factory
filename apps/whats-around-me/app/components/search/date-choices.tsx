import { useMessages } from "../../hooks/use-messages";
import { useToday } from "../../hooks/use-today";
import type { DayRange } from "../../models/day-range";
import { ChoiceChip } from "../ui/choice-chip";
import { presetRange, type DatePreset } from "./date-presets";
import { DateRangePopover } from "./date-range-popover";

type Props = {
  current: DayRange | null;
  /** A range to search, or null for "any date" (the default two months). */
  onApply: (range: DayRange | null) => void;
  /** A little larger on a computer, beside the search bar that stands alone on the page. */
  large?: boolean;
  /** The button at the end of the row, always in sight while the dates scroll: the filter. */
  children?: React.ReactNode;
};

/** The dates scroll on narrow phones, up to the button beside them. */
const DATES = "-ml-4 flex min-w-0 grow items-center gap-1.5 overflow-x-auto py-1 pl-4 [scrollbar-width:none] md:gap-2";
const LARGE = "md:[&_button]:h-11 md:[&_button]:px-4 md:[&_button]:text-base";

const QUICK: DatePreset[] = ["today", "weekend"];

/** "When?", under the search bar on a phone and beside it on a computer: the usual answers one tap away, and the calendar for any other dates. */
export function DateChoices({ current, onApply, large = false, children }: Props) {
  const t = useMessages();
  const today = useToday();
  // On a Sunday "today" and "weekend" are the same day: only the first one is marked.
  const chosen = QUICK.find((preset) => sameRange(presetRange(preset, today), current)) ?? null;

  return (
    <div className={`-my-1 flex min-w-0 items-center gap-1.5 md:gap-2 ${large ? LARGE : ""}`}>
      <div role="group" aria-label={t.dates.title} className={DATES}>
        <ChoiceChip isSelected={current === null} onChange={() => onApply(null)}>
          {t.dates.anyDate}
        </ChoiceChip>
        {QUICK.map((preset) => (
          <ChoiceChip key={preset} isSelected={chosen === preset} onChange={() => onApply(presetRange(preset, today))}>
            {t.dates[preset]}
          </ChoiceChip>
        ))}
        <div className="ml-auto shrink-0">
          <DateRangePopover current={current} onApply={onApply} look={current && !chosen ? "chosen" : "plain"} />
        </div>
      </div>
      {children}
    </div>
  );
}

function sameRange(a: DayRange, b: DayRange | null): boolean {
  return b !== null && a.from === b.from && a.to === b.to;
}
