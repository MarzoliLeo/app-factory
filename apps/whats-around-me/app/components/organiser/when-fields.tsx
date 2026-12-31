import { use, useEffect, useId, useState } from "react";
import { RangeCalendar } from "@heroui/react";
import { parseDate } from "@internationalized/date";
import { RangeCalendarStateContext } from "react-aria-components/RangeCalendar";

import { useLocale, useMessages } from "../../hooks/use-messages";
import { formatDayRange } from "../../i18n/format";
import { addDays } from "../../models/day-range";
import type { SubmissionDetails } from "../../models/event-submission";
import type { SubmissionErrors } from "../../services/submissions/submission-input";
import { CalendarIcon, ChevronDownIcon } from "../icons";

type Props = { sent: Partial<SubmissionDetails> | null; today: string; errors: SubmissionErrors; onChange: () => void };
type Days = { first: string; last: string } | null;

/** Every quarter of an hour. */
const TIMES = Array.from({ length: 96 }, (_, index) => `${String(Math.floor(index / 4)).padStart(2, "0")}:${String((index % 4) * 15).padStart(2, "0")}`);

/**
 * When it is: the calendar, open, with the times below it. One tap is one day, already chosen; a second one makes it the
 * first and the last. What is chosen travels in hidden fields (firstDay,
 * lastDay, startTime, endTime), the same ones the server reads and checks.
 */
export function WhenFields({ sent, today, errors, onChange }: Props) {
  const t = useMessages().organiser;
  const locale = useLocale();
  const [days, setDays] = useState<Days>(sent?.firstDay ? { first: sent.firstDay, last: sent.lastDay ?? sent.firstDay } : null);
  const [startTime, setStartTime] = useState(sent?.startTime ?? "");
  const [endTime, setEndTime] = useState(sent?.endTime ?? "");
  const error = errors.firstDay ? t.errors.firstDay : errors.lastDay ? t.errors.lastDay : null;

  const times = startTime && (endTime ? `${startTime}–${endTime}` : startTime);
  const summary = days && [formatDayRange(days.first, days.last, locale), times].filter(Boolean).join(", ");
  const noting =
    <T,>(set: (value: T) => void) =>
    (value: T) => {
      set(value);
      onChange();
    };

  return (
    <div className="grid max-w-md gap-5" data-invalid={error ? true : undefined}>
      <input type="hidden" name="firstDay" value={days?.first ?? ""} />
      <input type="hidden" name="lastDay" value={days?.last ?? ""} />
      <input type="hidden" name="startTime" value={startTime} />
      <input type="hidden" name="endTime" value={startTime ? endTime : ""} />

      <RangeCalendar
        aria-label={t.when}
        className="w-full max-w-full"
        minValue={parseDate(today)}
        maxValue={parseDate(addDays(today, 365))}
        defaultFocusedValue={parseDate(days && days.first > today ? days.first : today)}
        value={days && { start: parseDate(days.first), end: parseDate(days.last) }}
        onChange={(range) => range && noting(setDays)({ first: range.start.toString(), last: range.end.toString() })}
      >
        <FirstTap onChoose={(day) => noting(setDays)({ first: day, last: day })} />
        <RangeCalendar.Header>
          <RangeCalendar.Heading />
          <RangeCalendar.NavButton slot="previous" aria-label={t.previousMonth} />
          <RangeCalendar.NavButton slot="next" aria-label={t.nextMonth} />
        </RangeCalendar.Header>
        <RangeCalendar.Grid>
          <RangeCalendar.GridHeader>{(day) => <RangeCalendar.HeaderCell>{day}</RangeCalendar.HeaderCell>}</RangeCalendar.GridHeader>
          <RangeCalendar.GridBody>{(date) => <RangeCalendar.Cell date={date} />}</RangeCalendar.GridBody>
        </RangeCalendar.Grid>
      </RangeCalendar>

      <div className="grid gap-2">
        <div className="grid grid-cols-2 gap-3">
          <TimeChoice label={t.startTime} value={startTime} onChange={noting(setStartTime)} />
          <TimeChoice label={t.endTime} value={endTime} onChange={noting(setEndTime)} isDisabled={!startTime} />
        </div>
        <p className="text-sm text-muted">{t.timesHint}</p>
      </div>

      {error ? (
        <p role="alert" className="text-sm text-danger">
          {error}
        </p>
      ) : (
        summary && (
          <p role="status" className="animate-fade-in flex items-center gap-2 font-semibold">
            <CalendarIcon className="size-4.5 text-accent-soft-foreground" />
            {summary}
          </p>
        )
      )}
    </div>
  );
}

/** The calendar tells its choice only at the second tap: this one tells the first, which is a day already. */
function FirstTap({ onChoose }: { onChoose: (day: string) => void }) {
  const first = use(RangeCalendarStateContext)?.anchorDate?.toString();
  useEffect(() => {
    if (first) onChoose(first);
  }, [first]);
  return null;
}

type TimeChoiceProps = { label: string; value: string; onChange: (time: string) => void; isDisabled?: boolean };

/**
 * A time from the list, every quarter of an hour; the first line means not stated. The browser's own list: on a phone
 * it is the system's wheel, on a computer typing "21" jumps to 21:00.
 */
function TimeChoice({ label, value, onChange, isDisabled = false }: TimeChoiceProps) {
  const id = useId();
  return (
    <div className="grid gap-1">
      <label htmlFor={id} className={`text-sm font-medium ${isDisabled ? "text-muted" : ""}`}>
        {label}
      </label>
      <div className="relative">
        <select
          id={id}
          value={value}
          disabled={isDisabled}
          onChange={(event) => onChange(event.target.value)}
          className="h-11 w-full cursor-pointer appearance-none rounded-field bg-field ps-3.5 pe-9 tabular-nums transition-colors hover:bg-field-hover focus-visible:outline-2 focus-visible:outline-focus disabled:cursor-default disabled:opacity-50"
        >
          <option value="">--:--</option>
          {TIMES.map((time) => (
            <option key={time} value={time}>
              {time}
            </option>
          ))}
        </select>
        <ChevronDownIcon aria-hidden className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
      </div>
    </div>
  );
}
