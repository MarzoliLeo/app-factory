import { useState } from "react";
import { Button, Card, Chip } from "@heroui/react";
import { useFetcher } from "react-router";

import { useMessages } from "../../hooks/use-messages";
import type { SavedEvent } from "../../models/saved-event";
import { reminderDay } from "../../models/reminder-day";
import { DateSign } from "../events/event-card/date-sign";
import { EventPhoto } from "../events/event-card/event-photo";
import { EventActions } from "../events/event-card/event-actions";
import { BellIcon, ChevronDownIcon, MailIcon, TrashIcon } from "../icons";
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

  // Removed at once; the list reloads in the background.
  if (remover.formData) return null;

  return (
    <Card
      render={(props) => <article {...props} />}
      className={`event-card gap-3 p-3.5 ${past ? "opacity-70" : ""}`}
      style={{ "--index": index } as React.CSSProperties}
    >
      <div className="grid grid-cols-[3rem_minmax(0,1fr)_5rem] gap-3">
        <DateSign day={saved.day} />
        <div className="grid min-w-0 content-start gap-1">
          <span className="text-xs font-semibold text-accent-soft-foreground">{t.category[event.category]}</span>
          <h2 className="text-base leading-snug font-bold tracking-tight text-balance">{event.title}</h2>
          {place && <p className="text-sm leading-snug text-muted">{place}</p>}
          {event.openingHours && <p className="text-xs text-muted">{event.openingHours}</p>}
          {saved.reminder && reminderDay(saved.day, firstSendDay) !== null && (
            <Chip size="sm" variant="soft" color="accent" className="mt-1 justify-self-start">
              <MailIcon className="size-3.5" />
              {t.savedTab.reminderOn}
            </Chip>
          )}
        </div>
        <EventPhoto image={event.image} className="size-20 rounded-xl" />
      </div>

      <div className="flex gap-2">
        <EventActions event={event} className="flex-1" />
        <remover.Form method="post" action="/saved">
          <input type="hidden" name="intent" value="remove" />
          <input type="hidden" name="eventId" value={event.id} />
          <Button type="submit" isIconOnly variant="tertiary" aria-label={t.savedTab.remove} className="text-muted">
            <TrashIcon className="size-4" />
          </Button>
        </remover.Form>
      </div>

      {!past && (
        <Button variant="secondary" fullWidth onPress={() => setCalendarOpen((open) => !open)} aria-expanded={calendarOpen}>
          <BellIcon className="size-4" />
          {t.savedTab.remindMe}
          <ChevronDownIcon className={`size-4 transition-transform ${calendarOpen ? "rotate-180" : ""}`} />
        </Button>
      )}
      {calendarOpen && !past && <AddToCalendar saved={saved} firstSendDay={firstSendDay} />}
    </Card>
  );
}
