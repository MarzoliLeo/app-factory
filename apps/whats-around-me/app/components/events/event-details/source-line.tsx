import type { Event } from "../../../models/event";
import { eventDataSource } from "../../../models/data-source";
import { useMessages } from "../../../hooks/use-messages";
import { useReportEngagement } from "../../../hooks/use-report-engagement";
import { ShieldIcon } from "../../icons";

/**
 * "Information adapted from comune.forli.fc.it (CC BY 4.0)": the event's own page at the source, so anyone can check
 * it. The licence asks for all three: who, under which licence, and that we did not copy it as it was.
 */
export function SourceLine({ event: { id, source } }: { event: Pick<Event, "id" | "source"> }) {
  const t = useMessages();
  const report = useReportEngagement();
  const host = new URL(source.url).hostname.replace(/^(www\d*|stage)\./, "");
  const dataSource = eventDataSource(source.provider);
  return (
    <p className="flex items-center gap-2.5 text-sm text-muted">
      <ShieldIcon className="size-5 shrink-0 text-accent-soft-foreground" />
      <span className="min-w-0 break-words">
        {dataSource?.publishedAsIs ? t.sourceAsIs : t.sourceFrom}{" "}
        <a
          href={source.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => report(id, "website")}
          className="font-semibold text-foreground underline underline-offset-3"
        >
          {host}
        </a>
        {dataSource && (
          <>
            {" ("}
            <a href={dataSource.licenceUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-3">
              {dataSource.licence}
            </a>
            )
          </>
        )}
      </span>
    </p>
  );
}
