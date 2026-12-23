import { useId } from "react";

import { useMessages } from "../../hooks/use-messages";
import { formatHour } from "../../i18n/format";
import { HOURS, isStillToCome, type LocalHour, type ReminderTime } from "../../models/reminder-time";
import { ChevronDownIcon } from "../icons";
import { segmentedItem, segmentedTrack } from "../ui/segmented";

type Props = {
  /** The day the person plans to go. */
  eventDay: string;
  now: LocalHour;
  value: ReminderTime;
  onChange: (time: ReminderTime) => void;
};

const DAYS_BEFORE = [1, 0] as const;

/** "When?": the day before or the day itself, and the hour. What has already gone by cannot be chosen. */
export function ReminderTimeField({ eventDay, now, value, onChange }: Props) {
  const t = useMessages().savedTab;
  const id = useId();
  const hoursLeft = (daysBefore: ReminderTime["daysBefore"]) => HOURS.filter((hour) => isStillToCome(eventDay, { daysBefore, hour }, now));
  const hours = hoursLeft(value.daysBefore);

  /** Keeps the hour when it is still to come on the other day, otherwise the first one that is. */
  function changeDay(daysBefore: ReminderTime["daysBefore"]) {
    const left = hoursLeft(daysBefore);
    onChange({ daysBefore, hour: left.includes(value.hour) ? value.hour : left[0] });
  }

  return (
    <fieldset className="grid gap-2">
      <legend className="mb-2 text-sm font-semibold">{t.remindWhen}</legend>
      <div className="grid gap-2 min-[23rem]:grid-cols-[minmax(0,1fr)_6.25rem]">
        <div className={`${segmentedTrack} h-12 text-sm font-semibold`}>
          {DAYS_BEFORE.map((daysBefore) => (
            <label key={daysBefore} className="grid cursor-pointer has-disabled:cursor-default has-disabled:opacity-40">
              <input
                type="radio"
                name={id}
                checked={value.daysBefore === daysBefore}
                disabled={hoursLeft(daysBefore).length === 0}
                onChange={() => changeDay(daysBefore)}
                className="peer sr-only"
              />
              <span
                className={`grid place-items-center px-1 leading-tight peer-focus-visible:outline-2 peer-focus-visible:outline-focus ${segmentedItem(value.daysBefore === daysBefore)}`}
              >
                {daysBefore === 1 ? t.dayBefore : t.sameDay}
              </span>
            </label>
          ))}
        </div>
        {/* The browser's own list: on a phone it is the system's wheel. */}
        <div className="relative">
          <select
            aria-label={t.remindHour}
            value={value.hour}
            onChange={(event) => onChange({ ...value, hour: Number(event.target.value) })}
            className="h-12 w-full cursor-pointer appearance-none rounded-field bg-default ps-4 pe-9 text-base font-semibold tabular-nums transition-colors hover:bg-default-hover focus-visible:outline-2 focus-visible:outline-focus"
          >
            {hours.map((hour) => (
              <option key={hour} value={hour}>
                {formatHour(hour)}
              </option>
            ))}
          </select>
          <ChevronDownIcon aria-hidden className="pointer-events-none absolute end-3 top-1/2 size-4 -translate-y-1/2 text-muted" />
        </div>
      </div>
    </fieldset>
  );
}
