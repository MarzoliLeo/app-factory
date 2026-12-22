import { usePointed } from "../../hooks/use-pointed";
import { useLocale } from "../../hooks/use-messages";
import type { MonitorMessages } from "../../i18n/monitor-messages";
import type { DayValue } from "../../services/sources/source-report";
import { PointedLabel } from "./pointed-label";

/** One column a day, from zero. Pointing at a day, or tapping it, says at once its number and the change from the day before. */
export function DayTrend({ t, days }: { t: MonitorMessages; days: DayValue[] }) {
  const locale = useLocale();
  const { pointed, container, markProps, leave } = usePointed();
  const long = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" });
  const short = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short", timeZone: "UTC" });
  const first = days[0];
  const last = days.at(-1);
  if (!first || !last) return <p className="text-muted">{t.trendEmpty}</p>;
  const highest = Math.max(1, ...days.map(({ value }) => value));
  const index = days.findIndex(({ day }) => day === pointed?.id);
  const shown = days[index];
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-1.5">
      <div ref={container} onPointerLeave={leave} className="relative">
        <ol className="flex h-32 items-end border-b border-border-strong">
          {days.map(({ day, value }) => (
            <li key={day} className="h-full max-w-12 flex-1">
              {/* The whole height answers, not only the column: a low day is as easy to hit as a high one. */}
              <button type="button" {...markProps(day)} aria-label={`${long.format(new Date(day))}: ${t.eventsCount(value)}`} className="flex size-full cursor-pointer items-end px-px">
                <span className={`block w-full rounded-t transition-[background-color] ${pointed?.id === day ? "bg-foreground" : "bg-accent"}`} style={{ height: `${(value / highest) * 100}%` }} />
              </button>
            </li>
          ))}
        </ol>
        {pointed && shown && (
          <PointedLabel at={pointed}>
            <span className="block first-letter:uppercase">{long.format(new Date(shown.day))}</span>
            <span className="block text-lg leading-tight font-extrabold">{t.eventsCount(shown.value)}</span>
            {index > 0 && <span className="block">{t.fromDayBefore(shown.value - days[index - 1]!.value)}</span>}
          </PointedLabel>
        )}
      </div>
      <p aria-hidden className="flex max-w-full justify-between text-sm text-muted" style={{ width: `${days.length * 3}rem` }}>
        <span>{short.format(new Date(first.day))}</span>
        {last !== first && <span>{short.format(new Date(last.day))}</span>}
      </p>
    </div>
  );
}
