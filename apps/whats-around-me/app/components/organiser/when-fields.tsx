import { useId, useState } from "react";
import { Button, Calendar, Popover, RangeCalendar, Sheet, Switch } from "@heroui/react";
import { parseDate } from "@internationalized/date";

import { useLocale, useMessages } from "../../hooks/use-messages";
import { useWideScreen } from "../../hooks/use-wide-screen";
import { formatDayRange } from "../../i18n/format";
import { addDays } from "../../models/day-range";
import type { SubmissionDetails } from "../../models/event-submission";
import type { SubmissionErrors } from "../../services/submissions/submission-input";
import { CalendarIcon, ChevronDownIcon } from "../icons";

type Props = { sent: SubmissionDetails | null; today: string; errors: SubmissionErrors };
type Days = { first: string; last: string } | null;

/** Every quarter of an hour. */
const TIMES = Array.from({ length: 96 }, (_, index) => `${String(Math.floor(index / 4)).padStart(2, "0")}:${String((index % 4) * 15).padStart(2, "0")}`);

/**
 * When it is, in one field: it opens a calendar with the times below it. Most events last several days, so a range is
 * the default; the switch turns it into a single day. What is chosen travels in hidden fields (firstDay, lastDay,
 * startTime, endTime), the same ones the server reads and checks.
 */
export function WhenFields({ sent, today, errors }: Props) {
  const t = useMessages().organiser;
  const locale = useLocale();
  const wide = useWideScreen();
  const [severalDays, setSeveralDays] = useState(sent === null || sent.lastDay !== sent.firstDay);
  const [days, setDays] = useState<Days>(sent && { first: sent.firstDay, last: sent.lastDay });
  const [startTime, setStartTime] = useState(sent?.startTime ?? "");
  const [endTime, setEndTime] = useState(sent?.endTime ?? "");
  const error = errors.firstDay ? t.errors.firstDay : errors.lastDay ? t.errors.lastDay : null;

  const times = startTime && (endTime ? `${startTime}–${endTime}` : startTime);
  const summary = days && [formatDayRange(days.first, days.last, locale), times].filter(Boolean).join(", ");
  const limits = { minValue: parseDate(today), maxValue: parseDate(addDays(today, 365)) };

  function changeSeveralDays(on: boolean) {
    setSeveralDays(on);
    if (!on && days) setDays({ first: days.first, last: days.first });
  }

  const field = (
    <Button
      variant="secondary"
      aria-labelledby="when-label when-value"
      className={`h-12 w-full justify-start gap-2.5 rounded-field bg-field px-3.5 text-left font-normal text-foreground ${error ? "ring-2 ring-danger" : ""}`}
    >
      <CalendarIcon className="size-4 shrink-0 text-muted" />
      <span id="when-value" className={summary ? "truncate" : "text-muted"}>
        {summary ?? t.whenPlaceholder}
      </span>
    </Button>
  );

  const choices = (
    <>
      <Switch isSelected={severalDays} onChange={changeSeveralDays} className="justify-self-start [--switch-control-bg:var(--border-strong)]">
        {/* Only Switch.Content reacts to taps, so the drawn switch is inside it. */}
        <Switch.Content>
          <Switch.Control>
            <Switch.Thumb />
          </Switch.Control>
          {t.severalDays}
        </Switch.Content>
      </Switch>

      {severalDays ? (
        <RangeCalendar
          aria-label={t.when}
          className="w-full max-w-full"
          {...limits}
          value={days && { start: parseDate(days.first), end: parseDate(days.last) }}
          onChange={(range) => range && setDays({ first: range.start.toString(), last: range.end.toString() })}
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
      ) : (
        <Calendar
          aria-label={t.when}
          className="w-full max-w-full"
          {...limits}
          value={days && parseDate(days.first)}
          onChange={(date) => setDays({ first: date.toString(), last: date.toString() })}
        >
          <Calendar.Header>
            <Calendar.Heading />
            <Calendar.NavButton slot="previous" />
            <Calendar.NavButton slot="next" />
          </Calendar.Header>
          <Calendar.Grid>
            <Calendar.GridHeader>{(day) => <Calendar.HeaderCell>{day}</Calendar.HeaderCell>}</Calendar.GridHeader>
            <Calendar.GridBody>{(date) => <Calendar.Cell date={date} />}</Calendar.GridBody>
          </Calendar.Grid>
        </Calendar>
      )}

      <div className="grid content-start gap-2 max-md:border-t max-md:border-separator max-md:pt-4">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-1">
          <TimeChoice label={t.startTime} value={startTime} onChange={setStartTime} />
          <TimeChoice label={t.endTime} value={endTime} onChange={setEndTime} isDisabled={!startTime} />
        </div>
        <p className="text-xs text-muted">{t.timesHint}</p>
      </div>
    </>
  );

  const done = (
    <Button slot="close" className={wide ? "" : "w-full"}>
      {t.done}
    </Button>
  );

  return (
    <div className="grid gap-1.5" data-invalid={error ? true : undefined}>
      <input type="hidden" name="firstDay" value={days?.first ?? ""} />
      <input type="hidden" name="lastDay" value={days?.last ?? ""} />
      <input type="hidden" name="startTime" value={startTime} />
      <input type="hidden" name="endTime" value={startTime ? endTime : ""} />

      <span id="when-label" className="text-sm font-medium">
        {t.when}
        <span className="text-danger">*</span>
      </span>
      {/* On a phone a sheet from the bottom, as tall as it needs; on a computer a window right at the field. */}
      {wide ? (
        <Popover>
          {field}
          <Popover.Content placement="bottom start" className="flex w-[34rem] flex-col overflow-hidden">
            <Popover.Dialog className="flex min-h-0 flex-col p-0">
              <Popover.Heading className="sr-only">{t.when}</Popover.Heading>
              <div className="grid min-h-0 grid-cols-[17rem_minmax(0,1fr)] gap-x-6 gap-y-4 overflow-y-auto p-4 *:first:col-span-2">{choices}</div>
              <div className="flex justify-end border-t border-separator px-4 py-3">{done}</div>
            </Popover.Dialog>
          </Popover.Content>
        </Popover>
      ) : (
        <Sheet>
          <Sheet.Trigger>{field}</Sheet.Trigger>
          <Sheet.Backdrop>
            <Sheet.Content>
              <Sheet.Dialog>
                <Sheet.Handle />
                <Sheet.Header className="sr-only">
                  <Sheet.Heading>{t.when}</Sheet.Heading>
                </Sheet.Header>
                <Sheet.Body className="grid gap-3">{choices}</Sheet.Body>
                <Sheet.Footer className="pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]">{done}</Sheet.Footer>
              </Sheet.Dialog>
            </Sheet.Content>
          </Sheet.Backdrop>
        </Sheet>
      )}
      {error && (
        <p role="alert" className="text-xs text-danger">
          {error}
        </p>
      )}
    </div>
  );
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
