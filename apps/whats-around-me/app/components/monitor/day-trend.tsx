import { useLocale } from "../../hooks/use-messages";
import type { MonitorMessages } from "../../i18n/monitor-messages";
import type { DayValue } from "../../services/sources/source-report";

interface DayTrendProps {
  t: MonitorMessages;
  days: DayValue[];
  /** The number a full column stands for; without it, the highest of the days. */
  full?: number;
}

/** One column a day, from zero; pointing at one (or a screen reader) says its day and number. */
export function DayTrend({ t, days, full }: DayTrendProps) {
  const format = new Intl.DateTimeFormat(useLocale(), { day: "numeric", month: "short", timeZone: "UTC" });
  const shown = (day: string) => format.format(new Date(day));
  const first = days[0];
  const last = days.at(-1);
  if (!first || !last) return <p className="text-muted">{t.trendEmpty}</p>;
  const highest = full ?? Math.max(1, ...days.map(({ value }) => value));
  return (
    <div className="grid gap-1.5">
      <ol className="flex h-28 items-end gap-0.5 border-b border-border-strong">
        {days.map(({ day, value }) => (
          <li key={day} title={`${shown(day)}: ${value}`} className="group flex h-full max-w-10 flex-1 items-end">
            <span className="sr-only">{`${shown(day)}: ${value}`}</span>
            <span aria-hidden className="block w-full rounded-t bg-accent transition-opacity group-hover:opacity-70" style={{ height: `${(value / highest) * 100}%` }} />
          </li>
        ))}
      </ol>
      <p aria-hidden className="text-sm text-muted">
        {shown(first.day)}: <span className="font-bold text-foreground">{first.value}</span>
        {last !== first && (
          <>
            {" – "}
            {shown(last.day)}: <span className="font-bold text-foreground">{last.value}</span>
          </>
        )}
      </p>
    </div>
  );
}
