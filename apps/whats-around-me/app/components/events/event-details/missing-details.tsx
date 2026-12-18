import { useLocale, useMessages } from "../../../hooks/use-messages";
import { formatList } from "../../../i18n/format";
import type { Event } from "../../../models/event";
import { eventGaps } from "../../../models/event-gaps";
import { Notice } from "../../ui/notice";

/** "La fonte non indica durata, orari e luogo esatto." with the page to check before going. Nothing when all is known. */
export function MissingDetails({ event }: { event: Event }) {
  const t = useMessages();
  const locale = useLocale();
  const gaps = eventGaps(event);
  if (gaps.length === 0) return null;
  return (
    <Notice>
      {t.notStated(formatList(gaps.map((gap) => t.gap[gap]), locale))}{" "}
      <a href={event.source.url} target="_blank" rel="noopener noreferrer" className="font-semibold underline underline-offset-3">
        {t.checkBeforeGoing}
      </a>
    </Notice>
  );
}
