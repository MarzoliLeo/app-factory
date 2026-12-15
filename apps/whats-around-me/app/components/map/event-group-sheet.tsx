import { CloseButton } from "@heroui/react";

import type { EventListing } from "../../models/event-listing";
import { useLocale, useMessages } from "../../hooks/use-messages";
import { formatDay } from "../../i18n/format";
import { EventPhoto } from "../events/event-card/event-photo";
import { ChevronRightIcon } from "../icons";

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
    <div className="event-sheet absolute inset-x-2 bottom-12 z-10 grid max-h-[calc(100%-4.5rem)] content-start gap-2 overflow-y-auto rounded-[1.25rem] bg-overlay p-3 shadow-overlay">
      <div className="flex items-center justify-between gap-2 pl-1">
        <h2 className="text-sm font-bold">{t.map.samePlace(events.length)}</h2>
        <CloseButton onPress={onClose} aria-label={t.map.close} />
      </div>
      <ul className="grid divide-y divide-separator">
        {events.map((event, index) => (
          <li key={event.id} className="event-card" style={{ "--index": index } as React.CSSProperties}>
            <button
              type="button"
              onClick={() => onChoose(event.id)}
              className="grid w-full cursor-pointer grid-cols-[3rem_minmax(0,1fr)_1rem] items-center gap-3 rounded-xl px-1 py-2 text-left transition-colors hover:bg-surface-secondary"
            >
              <EventPhoto image={event.image} className="size-12 rounded-xl" />
              <span className="grid min-w-0 gap-0.5">
                <span className="truncate text-xs font-semibold text-accent-soft-foreground">
                  {t.category[event.category]} · {formatDay(event.nextDay, locale)}
                </span>
                <span className="truncate text-sm font-bold">{event.title}</span>
              </span>
              <ChevronRightIcon className="size-4 text-muted" />
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
