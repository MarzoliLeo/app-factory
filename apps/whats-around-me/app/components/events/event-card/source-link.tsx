import type { EventSource } from "../../../models/event";
import { useMessages } from "../../../hooks/use-messages";
import { ExternalIcon } from "../../icons";

/** "Event page: emiliaromagnaturismo.it", right under the title of an open card. Licence credits are in the Sources panel. */
export function SourceLink({ source }: { source: EventSource }) {
  const t = useMessages();
  const host = new URL(source.url).hostname.replace(/^(www|stage)\./, "");
  return (
    <a
      href={source.url}
      target="_blank"
      rel="noopener noreferrer"
      className="flex items-center gap-1.5 justify-self-start text-sm font-semibold text-accent-soft-foreground underline underline-offset-4"
    >
      {t.sourcePage}: {host}
      <ExternalIcon className="size-3.5 shrink-0" />
    </a>
  );
}
