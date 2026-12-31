import type { ReviewSummary as Summary, Stars as StarsCount } from "../../models/event-review";
import { useLocale, useMessages } from "../../hooks/use-messages";
import { formatPercent, formatStars } from "../../i18n/format";
import { Stars } from "./stars";

type Props = {
  summary: Summary;
  /** The rows that can be tapped, to read only the reviews with that many stars. */
  choices: ReadonlySet<StarsCount>;
  chosen: StarsCount | null;
  onChoose: (stars: StarsCount | null) => void;
};

/** At a glance, as shops do: the average, and how many reviews out of a hundred gave each number of stars. */
export function ReviewSummary({ summary: { count, average, byStars }, choices, chosen, onChoose }: Props) {
  const t = useMessages().reviews;
  const locale = useLocale();
  return (
    <div className="grid grid-cols-[auto_minmax(0,1fr)] items-center gap-x-6 sm:gap-x-8">
      <div className="grid justify-items-start gap-1.5">
        <p className="flex items-baseline gap-1.5">
          <span className="text-5xl leading-none font-extrabold tracking-tight">{formatStars(average, locale)}</span>
          <span className="text-sm text-muted">{t.outOfFive}</span>
        </p>
        <Stars value={average} className="size-5" />
        <span className="text-sm text-muted">{t.count(count)}</span>
      </div>
      <ul className="grid">
        {byStars.map((row) => (
          <li key={row.stars}>
            <button
              type="button"
              aria-label={t.row(row.stars, row.count)}
              aria-pressed={chosen === row.stars}
              disabled={!choices.has(row.stars)}
              onClick={() => onChoose(chosen === row.stars ? null : row.stars)}
              className={`grid w-full grid-cols-[0.75rem_minmax(0,1fr)_2.5rem] items-center gap-2 rounded-lg px-1.5 py-1 text-sm text-muted tabular-nums transition enabled:cursor-pointer enabled:hover:bg-accent-soft ${chosen === row.stars ? "bg-accent-soft font-semibold text-foreground" : ""} ${chosen !== null && chosen !== row.stars ? "opacity-55" : ""}`}
            >
              <span>{row.stars}</span>
              <span className="h-2.5 overflow-hidden rounded-full bg-default">
                <span className="block h-full origin-left animate-grow rounded-full bg-(--gold)" style={{ width: `${(row.count / count) * 100}%` }} />
              </span>
              <span className="text-right">{formatPercent(row.count / count, locale)}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
