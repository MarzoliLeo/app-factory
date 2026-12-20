import { useLocale, useMessages } from "../../../hooks/use-messages";
import { formatList } from "../../../i18n/format";
import type { Event } from "../../../models/event";
import { eventGaps } from "../../../models/event-gaps";
import { AlertIcon } from "../../icons";
import { Fact } from "./fact";

/**
 * The first fact when the source leaves something out: "Controlla la pagina ufficiale prima di andare", linked,
 * over "La fonte non indica orari e luogo esatto." Nothing when all is known.
 */
export function MissingDetails({ event }: { event: Event }) {
  const t = useMessages();
  const locale = useLocale();
  const gaps = eventGaps(event);
  if (gaps.length === 0) return null;
  return (
    <Fact icon={<AlertIcon />} note={t.notStated(formatList(gaps.map((gap) => t.gap[gap]), locale))}>
      <a href={event.source.url} target="_blank" rel="noopener noreferrer" className="underline underline-offset-3">
        {t.checkBeforeGoing}
      </a>
    </Fact>
  );
}
