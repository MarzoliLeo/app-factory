import type { EventOrganiser } from "../../../models/event";
import { useMessages } from "../../../hooks/use-messages";
import { UserIcon } from "../../icons";

/** "Pubblicato da Madame Butterfly": the words come from the organiser, not from a source with a licence (SourceLine). */
export function OrganiserLine({ organiser }: { organiser: EventOrganiser }) {
  const t = useMessages();
  return (
    <p className="flex items-center gap-2.5 text-sm text-muted">
      <UserIcon className="size-5 shrink-0 text-accent-soft-foreground" />
      <span className="min-w-0 break-words">
        {t.organiser.publishedBy}{" "}
        {organiser.link ? (
          <a href={organiser.link} target="_blank" rel="noopener noreferrer nofollow" className="font-semibold text-foreground underline underline-offset-3">
            {organiser.name}
          </a>
        ) : (
          <span className="font-semibold text-foreground">{organiser.name}</span>
        )}
      </span>
    </p>
  );
}
