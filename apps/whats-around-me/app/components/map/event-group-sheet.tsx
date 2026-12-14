import type { EventListing } from "../../models/event-listing";
import { useLocale, useMessages } from "../../hooks/use-messages";
import { formatDay } from "../../i18n/format";
import { EventPhoto } from "../events/event-card/event-photo";
import { CloseIcon } from "../icons";

type Props = {
  /** Events at the very same spot (one venue, several events): no zoom can separate their pins. */
  events: EventListing[];
  onChoose: (id: string) => void;
  onClose: () => void;
};

/**
 * The panel that rises when a group of events sharing one spot is tapped: one row per event (picture, category,
 * title, day). Tapping a row opens that event's panel, as if its own pin had been tapped.
 */
export function EventGroupSheet({ events, onChoose, onClose }: Props) {
  const t = useMessages();
  const locale = useLocale();
  return (
    <div className="event-sheet absolute inset-x-2 bottom-18 z-10 grid max-h-[calc(100%-5.5rem)] content-start gap-2 overflow-y-auto rounded-card bg-background p-2 shadow-lg">
      <div className="flex items-center justify-between gap-2 pl-1">
        <h2 className="text-sm font-extrabold">{t.map.samePlace(events.length)}</h2>
        <button
          type="button"
          onClick={onClose}
          className="flex items-center gap-1 rounded-full px-2 text-sm font-semibold text-ink-muted transition-colors hover:text-ink"
        >
          <CloseIcon className="size-4" />
          {t.map.close}
        </button>
      </div>
      <ul className="grid gap-1.5">
        {events.map((event, index) => (
          <li key={event.id} className="event-card" style={{ "--index": index } as React.CSSProperties}>
            <button
              type="button"
              onClick={() => onChoose(event.id)}
              className="grid w-full cursor-pointer grid-cols-[3rem_minmax(0,1fr)] items-center gap-3 rounded-control border border-line bg-surface p-2 text-left transition-colors hover:border-line-strong"
            >
              <EventPhoto image={event.image} className="size-12 rounded-control" />
              <span className="grid min-w-0 gap-0.5">
                <span className="truncate text-[0.68rem] font-bold tracking-wider text-accent-ink uppercase">
                  {t.category[event.category]} · {formatDay(event.nextDay, locale)}
                </span>
                <span className="truncate text-sm font-extrabold">{event.title}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
