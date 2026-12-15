import { useState } from "react";
import { Button, Popover, RangeCalendar } from "@heroui/react";
import { parseDate } from "@internationalized/date";

import { useMessages } from "../../hooks/use-messages";
import { useToday } from "../../hooks/use-today";
import { addDays, MAX_RANGE_DAYS, type DayRange } from "../../models/day-range";
import { CalendarIcon } from "../icons";
import { presetRange, type DatePreset } from "./date-presets";

type Props = {
  current: DayRange | null;
  /** A range to search, or null for "any date" (the default two months). */
  onApply: (range: DayRange | null) => void;
};

const PRESETS: DatePreset[] = ["today", "weekend", "nextWeek"];

/**
 * "When?": the calendar icon of the search bar and the panel that opens right at it, with quick choices (each
 * searches at once) and a calendar for any two dates. Past days cannot be picked, nor ranges longer than the search
 * allows. Dates travel as YYYY-MM-DD strings; the calendar works with @internationalized/date values, converted only here.
 */
export function DateRangePopover({ current, onApply }: Props) {
  const t = useMessages();
  const today = useToday();
  const [isOpen, setIsOpen] = useState(false);
  const [picked, setPicked] = useState(current);

  function changeOpen(open: boolean) {
    if (open) setPicked(current); // forget dates picked earlier but never applied
    setIsOpen(open);
  }

  function apply(range: DayRange | null) {
    setIsOpen(false);
    onApply(range);
  }

  return (
    <Popover isOpen={isOpen} onOpenChange={changeOpen}>
      <Button
        isIconOnly
        size="sm"
        variant={current ? "secondary" : "ghost"}
        aria-label={t.dates.open}
        className={current ? "text-accent-soft-foreground" : "text-muted"}
      >
        <CalendarIcon className="size-5" />
      </Button>
      <Popover.Content placement="bottom end" className="w-80 max-w-[calc(100vw-1.5rem)]">
        <Popover.Dialog className="grid gap-4 p-4">
          <Popover.Arrow />
          <Popover.Heading className="sr-only">{t.dates.title}</Popover.Heading>
          <div className="flex flex-wrap gap-1.5">
            {PRESETS.map((preset) => (
              <Button key={preset} variant="secondary" size="sm" className="px-3" onPress={() => apply(presetRange(preset, today))}>
                {t.dates[preset]}
              </Button>
            ))}
          </div>
          <RangeCalendar
            aria-label={t.dates.title}
            className="w-full max-w-full"
            minValue={parseDate(today)}
            maxValue={parseDate(addDays(today, MAX_RANGE_DAYS))}
            value={picked && { start: parseDate(picked.from), end: parseDate(picked.to) }}
            onChange={(range) => setPicked(range && { from: range.start.toString(), to: range.end.toString() })}
          >
            <RangeCalendar.Header>
              <RangeCalendar.Heading />
              <RangeCalendar.NavButton slot="previous" />
              <RangeCalendar.NavButton slot="next" />
            </RangeCalendar.Header>
            <RangeCalendar.Grid>
              <RangeCalendar.GridHeader>{(day) => <RangeCalendar.HeaderCell>{day}</RangeCalendar.HeaderCell>}</RangeCalendar.GridHeader>
              <RangeCalendar.GridBody>{(date) => <RangeCalendar.Cell date={date} />}</RangeCalendar.GridBody>
            </RangeCalendar.Grid>
          </RangeCalendar>
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="tertiary" onPress={() => apply(null)}>
              {t.dates.anyDate}
            </Button>
            <Button size="sm" isDisabled={!picked} onPress={() => picked && apply(picked)}>
              {t.dates.apply}
            </Button>
          </div>
        </Popover.Dialog>
      </Popover.Content>
    </Popover>
  );
}
