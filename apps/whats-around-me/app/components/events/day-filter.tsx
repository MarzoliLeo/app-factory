import { useLocale, useMessages } from "../../hooks/use-messages";
import { dayParts } from "../../i18n/format";
import { addDays } from "../../models/day-range";

type Props = {
  /** The days of the chosen range, in order. */
  days: string[];
  /** How many events are on that day. */
  countOn: (day: string) => number;
  /** The day shown, or null for all of them. */
  selected: string | null;
  /** A day to show, or null for all of them. */
  onSelect: (day: string | null) => void;
  onClose: () => void;
};

/**
 * Opened from the dates in the results heading: the chosen days as a calendar, Monday first,
 * each with how many events are on it. Tapping a day shows only its events; days without events are dimmed.
 */
export function DayFilter({ days, countOn, selected, onSelect, onClose }: Props) {
  const t = useMessages();
  const locale = useLocale();
  const offset = mondayOffset(days[0]);
  const week = Array.from({ length: 7 }, (_, index) => dayParts(addDays(days[0], index - offset), locale).weekdayShort);

  return (
    <div
      id="day-filter"
      role="dialog"
      aria-label={t.dayFilter.label}
      onKeyDown={(event) => event.key === "Escape" && onClose()}
      className="date-panel grid gap-3 rounded-card border border-line-strong bg-surface p-4 shadow-sm"
    >
      <h3 className="text-sm font-extrabold">{t.dayFilter.label}</h3>

      <div className="grid grid-cols-7 gap-1 text-center">
        {week.map((weekday) => (
          <span key={weekday} aria-hidden className="text-[0.65rem] font-bold text-ink-muted uppercase">
            {weekday}
          </span>
        ))}
        {offset > 0 && <span aria-hidden style={{ gridColumn: `span ${offset}` }} />}
        {days.map((day) => {
          const count = countOn(day);
          const active = day === selected;
          const { dayOfMonth, monthShort } = dayParts(day, locale);
          return (
            <button
              key={day}
              type="button"
              aria-pressed={active}
              aria-label={t.dayFilter.dayLabel(`${dayOfMonth} ${monthShort}`, count)}
              disabled={count === 0}
              onClick={() => onSelect(day)}
              className={`grid justify-items-center gap-0.5 rounded-control py-1.5 leading-none transition-colors disabled:opacity-35 ${
                active ? "bg-accent text-on-accent" : "hover:bg-accent-soft hover:text-accent-ink"
              }`}
            >
              <span className="text-base font-extrabold">{dayOfMonth}</span>
              <CountBadge count={count} inverted={active} />
            </button>
          );
        })}
      </div>

      {selected && (
        <button
          type="button"
          onClick={() => onSelect(null)}
          className="justify-self-start text-sm font-bold text-ink-muted underline underline-offset-4"
        >
          {t.dayFilter.allDays}
        </button>
      )}
    </div>
  );
}

/** The number of events on a day, as a small pill. */
function CountBadge({ count, inverted = false }: { count: number; inverted?: boolean }) {
  return (
    <span
      aria-hidden
      className={`min-w-5 rounded-full px-1.5 py-0.5 text-center text-[0.65rem] leading-none font-bold tabular-nums ${
        inverted ? "bg-surface text-accent-ink" : "bg-accent-soft text-accent-ink"
      }`}
    >
      {count}
    </span>
  );
}

/** How many columns come before the first day when the week starts on Monday. */
function mondayOffset(day: string): number {
  return (new Date(`${day}T00:00:00Z`).getUTCDay() + 6) % 7;
}
