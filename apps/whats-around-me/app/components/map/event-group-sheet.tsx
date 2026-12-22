import { CloseButton } from "@heroui/react";

import { hasExactPlace } from "../../models/event-gaps";
import type { EventListing } from "../../models/event-listing";
import { useLocale, useMessages } from "../../hooks/use-messages";
import { eventKind } from "../../i18n/event-kind";
import { formatDay, formatWeekdayDay } from "../../i18n/format";
import { VeiledPhoto } from "../events/age-gate/veiled-photo";
import { ChevronRightIcon } from "../icons";
import { eventsByDay } from "./events-by-day";
import { MapPanel } from "./map-panel";

type Props = {
  /** Events at the very same spot (one venue, or a town centre): no zoom can separate their pins. */
  events: EventListing[];
  onChoose: (id: string) => void;
  onClose: () => void;
};

/**
 * The panel that rises when a group of events sharing one spot is tapped: the events day by day, the day staying in
 * view while its events scroll, then those already running. Tapping one opens it, as if its own pin had been tapped. When
 * only the town of some is known, the panel says so: those events are not really all in one place.
 */
export function EventGroupSheet({ events, onChoose, onClose }: Props) {
  const t = useMessages();
  const locale = useLocale();
  const townOnly = events.filter((event) => !event.ageGate && !hasExactPlace(event)).length;
  return (
    <MapPanel>
      <div className="sticky top-0 z-10 flex h-14 items-center justify-between gap-2 bg-overlay pr-3 pl-4">
        <h2 className="text-base font-bold">{townOnly > 0 ? t.map.sameSpot(events.length) : t.map.samePlace(events.length)}</h2>
        <CloseButton onPress={onClose} aria-label={t.map.close} />
      </div>
      {townOnly > 0 && <p className="px-4 pb-2 text-sm leading-snug text-muted">{t.map.townOnly(townOnly, events.length)}</p>}
      {eventsByDay(events.filter((event) => !event.ongoing)).map(({ day, events: onDay }) => (
        <Section key={day} title={formatWeekdayDay(day, locale)} events={onDay} onChoose={onChoose} />
      ))}
      <Section title={t.ongoingHeading} events={events.filter((event) => event.ongoing)} onChoose={onChoose} />
    </MapPanel>
  );
}

function Section({ title, events, onChoose }: { title: string; events: EventListing[]; onChoose: (id: string) => void }) {
  const t = useMessages();
  const locale = useLocale();
  if (events.length === 0) return null;
  return (
    <section className="px-3 pb-2">
      <h3 className="sticky top-14 z-10 bg-overlay px-1 py-1.5 text-sm font-bold first-letter:uppercase">{title}</h3>
      <ul className="grid divide-y divide-separator">
        {events.map((event, index) => (
          <li key={event.id} className="event-card" style={{ "--index": Math.min(index, 8) } as React.CSSProperties}>
            <button
              type="button"
              onClick={() => onChoose(event.id)}
              className="grid w-full cursor-pointer grid-cols-[3rem_minmax(0,1fr)_1rem] items-center gap-3 rounded-xl px-1 py-2 text-left transition-colors hover:bg-surface-secondary"
            >
              <VeiledPhoto event={event} className="size-12 rounded-xl" markClass="text-sm" />
              <span className="grid min-w-0 gap-0.5">
                <span className="line-clamp-2 text-sm leading-snug font-bold">{event.ageGate ? t.adults.title : event.title}</span>
                <span className="truncate text-xs text-muted">
                  {[event.ageGate ? t.category[event.category] : eventKind(event, t), event.ongoing ? `${t.until} ${formatDay(event.lastDay, locale)}` : event.openingHours].filter(Boolean).join(", ")}
                </span>
              </span>
              <ChevronRightIcon className="size-4 text-muted" />
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
