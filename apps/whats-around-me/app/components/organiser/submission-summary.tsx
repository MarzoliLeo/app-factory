import { useLocale, useMessages } from "../../hooks/use-messages";
import { formatDayRange } from "../../i18n/format";
import type { SubmissionDetails } from "../../models/event-submission";

/** "Festa, 24 dic, 21:00" and the place: the lines under the title, for the author and for the reviewer. */
export function SubmissionSummary({ details }: { details: SubmissionDetails }) {
  const t = useMessages();
  const locale = useLocale();
  const times = [details.startTime, details.endTime].filter(Boolean).join("–");
  return (
    <div className="grid gap-0.5 text-sm text-muted">
      <p>{[t.category[details.category], formatDayRange(details.firstDay, details.lastDay, locale), times, details.adultsOnly && t.adults.mark].filter(Boolean).join(", ")}</p>
      <p>{[details.venueName, details.address].filter(Boolean).join(", ")}</p>
    </div>
  );
}
