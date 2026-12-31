import type { ReactNode } from "react";

import { useLocale, useMessages } from "../../hooks/use-messages";
import { formatDayRange } from "../../i18n/format";
import type { ReviewedSubmission } from "../../services/submissions/submission-repository";
import { ChevronDownIcon } from "../icons";

type Props = {
  title: string;
  /** What to say when there is nothing to list. */
  empty: string;
  submissions: ReviewedSubmission[];
  chosen: string | null;
  onChoose: (id: string | null) => void;
  /** On a phone the column is a section that opens and closes. */
  open: boolean;
  onToggle: () => void;
  /** On a phone the event opens under its line; on a computer it is shown beside the columns, and this is left out. */
  renderOpen?: (submission: ReviewedSubmission) => ReactNode;
  /** Those that change an event already online are marked. */
  markChanges?: boolean;
  className: string;
};

/** A list of events by name, for the reviewer: one line each, however many they are. */
export function ReviewColumn({ title, empty, submissions, chosen, onChoose, open, onToggle, renderOpen, markChanges = false, className }: Props) {
  const t = useMessages().organiser.review;
  const locale = useLocale();
  return (
    <section aria-label={title} className={`min-w-0 max-md:rounded-card max-md:border max-md:border-border ${className}`}>
      <h2 className="text-lg font-extrabold tracking-tight">
        <span className="max-md:hidden">{title}</span>
        <button type="button" aria-expanded={open} onClick={onToggle} className="flex min-h-14 w-full cursor-pointer items-center justify-between gap-3 rounded-card px-4 text-left focus-visible:outline-2 focus-visible:outline-focus md:hidden">
          {title}
          <ChevronDownIcon className={`size-5 shrink-0 text-muted transition-transform ${open ? "rotate-180" : ""}`} />
        </button>
      </h2>
      <div className={`md:-mx-2 md:mt-2 md:max-h-[calc(100dvh-15rem)] md:overflow-y-auto md:px-2 ${open ? "max-md:animate-fade-in" : "max-md:hidden"}`}>
        {submissions.length === 0 && <p className="py-3 text-sm text-muted max-md:px-4">{empty}</p>}
        <ul className="grid gap-1 pb-2 max-md:px-2">
          {submissions.map((submission) => {
            const { id, details, publishedAt } = submission;
            const here = chosen === id;
            return (
              <li key={id} className="min-w-0">
                <button
                  type="button"
                  aria-current={renderOpen ? undefined : here}
                  aria-expanded={renderOpen ? here : undefined}
                  onClick={() => onChoose(here && renderOpen ? null : id)}
                  className={`grid w-full cursor-pointer gap-0.5 rounded-field px-3 py-2.5 text-left transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus ${here ? "bg-accent-soft" : "hover:bg-default"}`}
                >
                  <span className="line-clamp-2 leading-snug font-bold break-words">{details.title}</span>
                  <span className="truncate text-sm text-muted">{[formatDayRange(details.firstDay, details.lastDay, locale), details.venueName ?? details.address].join(", ")}</span>
                  {markChanges && publishedAt && <span className="text-sm font-semibold text-accent-soft-foreground">{t.change}</span>}
                </button>
                {here && renderOpen && <div className="animate-fade-in px-2 pt-3 pb-5">{renderOpen(submission)}</div>}
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
