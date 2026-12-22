import { useLocale, useMessages } from "../../../hooks/use-messages";
import { useReportEngagement } from "../../../hooks/use-report-engagement";
import { formatList } from "../../../i18n/format";
import type { Event } from "../../../models/event";
import { eventGaps } from "../../../models/event-gaps";
import { AlertIcon } from "../../icons";
import { Fact } from "./fact";

/**
 * The first fact when the source leaves something out: "Controlla la pagina ufficiale prima di andare", linked,
 * over "La fonte non indica orari e luogo esatto." Nothing when all is known.
 * An event published by its organiser may have no page: then the poster is what to check, or there is just the note.
 */
export function MissingDetails({ event }: { event: Event }) {
  const t = useMessages();
  const locale = useLocale();
  const report = useReportEngagement();
  const gaps = eventGaps(event);
  if (gaps.length === 0) return null;
  const { organiser } = event;
  const list = formatList(gaps.map((gap) => t.gap[gap]), locale);
  if (organiser && !organiser.link) {
    const note = t.organiser.notStated(list);
    return organiser.poster ? <Fact icon={<AlertIcon />} note={note}>{t.organiser.checkPoster}</Fact> : <Fact icon={<AlertIcon />}>{note}</Fact>;
  }
  return (
    <Fact icon={<AlertIcon />} note={organiser ? t.organiser.notStated(list) : t.notStated(list)}>
      <a href={event.source.url} target="_blank" rel="noopener noreferrer" onClick={() => report(event.id, "website")} className="underline underline-offset-3">
        {t.checkBeforeGoing}
      </a>
    </Fact>
  );
}
