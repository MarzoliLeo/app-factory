import type { ReviewSummary as Summary } from "../../models/event-review";
import { useLocale, useMessages } from "../../hooks/use-messages";
import { formatStars } from "../../i18n/format";
import { Stars } from "./stars";

/** The average and how many reviews gave each number of stars. With one or two reviews there is only how many they are. */
export function ReviewSummary({ summary: { count, average, byStars } }: { summary: Summary }) {
  const t = useMessages().reviews;
  const locale = useLocale();
  if (average === null) return <p className="text-sm text-muted">{t.count(count)}</p>;
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-6">
      <div className="grid justify-items-start gap-1">
        <span className="text-[2.5rem] leading-none font-extrabold tracking-tight">{formatStars(average, locale)}</span>
        <Stars value={average} />
        <span className="text-sm text-muted">{t.count(count)}</span>
      </div>
      <ul className="grid gap-1.5">
        {byStars.map((row) => (
          <li key={row.stars} aria-label={t.row(row.stars, row.count)} className="grid grid-cols-[0.75rem_minmax(0,1fr)_1.5rem] items-center gap-2 text-xs text-muted tabular-nums">
            <span aria-hidden>{row.stars}</span>
            <span aria-hidden className="h-1.5 overflow-hidden rounded-full bg-default">
              <span className="block h-full origin-left animate-grow rounded-full bg-accent-soft-foreground" style={{ width: `${(row.count / count) * 100}%` }} />
            </span>
            <span aria-hidden className="text-right">
              {row.count}
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
