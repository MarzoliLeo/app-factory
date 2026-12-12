import { useState } from "react";
import { useFetcher } from "react-router";

import { useMessages } from "../../hooks/use-messages";
import type { SavedEvent } from "../../models/saved-event";
import { reminderDay } from "../../models/reminder-day";
import { DateSign } from "../events/event-card/date-sign";
import { EventPhoto } from "../events/event-card/event-photo";
import { BellIcon, ChevronDownIcon, MailIcon, NavigateIcon, TrashIcon } from "../icons";
import { AddToCalendar } from "./add-to-calendar";

type Props = {
  saved: SavedEvent;
  /** Today, YYYY-MM-DD: a past event has no calendar or reminder any more. */
  today: string;
  /** The first day a reminder email can still go out. */
  firstSendDay: string;
  /** Position in the list, used to stagger the entrance animation. */
  index: number;
};

/** A saved event: the day the user plans to go, where, and what they can do with it. */
export function SavedEventCard({ saved, today, firstSendDay, index }: Props) {
  const t = useMessages();
  const remover = useFetcher();
  const [calendarOpen, setCalendarOpen] = useState(false);
  const { event } = saved;
  const past = saved.day < today;
  const place = [event.venueName, event.address].filter(Boolean).join(", ");
  const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${event.latitude},${event.longitude}`;

  // Removed at once; the list reloads in the background.
  if (remover.formData) return null;

  return (
    <article
      className={`event-card grid gap-3 rounded-card border border-line bg-surface p-3 ${past ? "opacity-70" : ""}`}
      style={{ "--index": index } as React.CSSProperties}
    >
      <div className="grid grid-cols-[3.25rem_minmax(0,1fr)_4.5rem] gap-3">
        <DateSign day={saved.day} />
        <div className="grid min-w-0 gap-1">
          <span className="text-[0.68rem] font-bold tracking-wider text-accent-ink uppercase">{t.category[event.category]}</span>
          <h2 className="text-base leading-snug font-extrabold text-balance">{event.title}</h2>
          {place && <p className="text-sm leading-snug text-ink-muted">{place}</p>}
          {event.openingHours && <p className="text-xs font-semibold text-ink-muted">{event.openingHours}</p>}
          {saved.reminder && reminderDay(saved.day, firstSendDay) !== null && (
            <span className="flex items-center gap-1 text-xs font-bold text-accent-ink">
              <MailIcon className="size-3.5" />
              {t.savedTab.reminderOn}
            </span>
          )}
        </div>
        <EventPhoto image={event.image} className="size-18 rounded-control" />
      </div>

      <div className="flex gap-2">
        <a
          href={directionsUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex flex-1 items-center justify-center gap-1.5 rounded-control bg-accent py-2.5 text-sm font-bold text-on-accent transition-transform active:scale-[0.98]"
        >
          <NavigateIcon className="size-4" />
          {t.directions}
        </a>
        <remover.Form method="post" action="/saved">
          <input type="hidden" name="intent" value="remove" />
          <input type="hidden" name="eventId" value={event.id} />
          <button
            type="submit"
            aria-label={t.savedTab.remove}
            title={t.savedTab.remove}
            className="grid size-[2.625rem] place-items-center rounded-control border border-line-strong text-ink-muted transition-colors hover:border-accent hover:text-accent-ink"
          >
            <TrashIcon className="size-4" />
          </button>
        </remover.Form>
      </div>

      {!past && (
        <button
          type="button"
          onClick={() => setCalendarOpen((open) => !open)}
          aria-expanded={calendarOpen}
          className={`flex items-center justify-center gap-1.5 rounded-control border py-2.5 text-sm font-bold transition-[transform,background-color,border-color] active:scale-[0.98] ${
            calendarOpen ? "border-accent bg-accent-soft text-accent-ink" : "border-line-strong"
          }`}
        >
          <BellIcon className="size-4" />
          {t.savedTab.remindMe}
          <ChevronDownIcon className={`size-4 transition-transform ${calendarOpen ? "rotate-180" : ""}`} />
        </button>
      )}
      {calendarOpen && !past && <AddToCalendar saved={saved} firstSendDay={firstSendDay} />}
    </article>
  );
}
