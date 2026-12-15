import type { EventSource } from "../../../models/event";
import { useMessages } from "../../../hooks/use-messages";
import { ShieldIcon } from "../../icons";

/** "Information from emiliaromagnaturismo.it": the event's own page at the source, so anyone can check it. */
export function SourceLine({ source }: { source: EventSource }) {
  const t = useMessages();
  const host = new URL(source.url).hostname.replace(/^(www|stage)\./, "");
  return (
    <p className="flex items-center gap-2.5 text-sm text-muted">
      <ShieldIcon className="size-5 shrink-0 text-accent-soft-foreground" />
      <span className="min-w-0 break-words">
        {t.sourceFrom}{" "}
        <a
          href={source.url}
          target="_blank"
          rel="noopener noreferrer"
          className="font-semibold text-foreground underline underline-offset-3"
        >
          {host}
        </a>
      </span>
    </p>
  );
}
