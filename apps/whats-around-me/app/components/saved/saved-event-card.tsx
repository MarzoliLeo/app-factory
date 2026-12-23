import { useState } from "react";
import { Button, Chip, Modal } from "@heroui/react";
import { useFetcher } from "react-router";

import { useLocale, useMessages } from "../../hooks/use-messages";
import { eventKind } from "../../i18n/event-kind";
import { formatList } from "../../i18n/format";
import { eventGaps } from "../../models/event-gaps";
import type { ListedSavedEvent } from "../../models/saved-event";
import { reminderDay } from "../../models/reminder-day";
import { DateSign } from "../events/event-card/date-sign";
import { besideSign, EventCover } from "../events/event-card/event-cover";
import { EventActions } from "../events/event-card/event-actions";
import { BellIcon, MailIcon, TrashIcon } from "../icons";
import { AddToCalendar } from "./add-to-calendar";

type Props = {
  saved: ListedSavedEvent;
  /** Today, YYYY-MM-DD: a past event has no calendar or reminder any more. */
  today: string;
  /** The first day a reminder email can still go out. */
  firstSendDay: string;
  /** Position in the list, used to stagger the entrance animation. */
  index: number;
};

/**
 * A saved event: the day the user plans to go, where, and what they can do with it.
 * The card takes two rows of the list's grid (subgrid): the event and its buttons. Cards side by side share those rows,
 * so the buttons line up even when one title is longer.
 */
export function SavedEventCard({ saved, today, firstSendDay, index }: Props) {
  const t = useMessages();
  const locale = useLocale();
  const gaps = eventGaps(saved.event).map((gap) => t.gap[gap]);
  const remover = useFetcher();
  const [remindersOpen, setRemindersOpen] = useState(false);
  const { event } = saved;
  const past = saved.day < today;
  const place = [event.venueName, event.address].filter(Boolean).join(", ");

  // Removed at once; the list reloads in the background.
  if (remover.formData) return null;

  return (
    <article className={`event-card row-span-2 grid grid-cols-[minmax(0,1fr)] grid-rows-subgrid gap-3 ${past ? "opacity-70" : ""}`} style={{ "--index": index } as React.CSSProperties}>
      <div>
        <EventCover event={event} sign={<DateSign day={saved.day} />} />
        <div className={`grid min-h-16 content-start gap-1 ${besideSign}`}>
          <h2 className="text-lg leading-snug font-bold tracking-tight text-pretty">{event.title}</h2>
          <p className="text-sm leading-snug text-muted">{[place, eventKind(event, t)].filter(Boolean).join(", ")}</p>
          {event.openingHours && <p className="text-sm text-muted">{event.openingHours}</p>}
          {gaps.length > 0 && !past && <p className="text-sm leading-snug text-muted">{t.notStated(formatList(gaps, locale))}</p>}
          {saved.reminder && reminderDay(saved.day, firstSendDay) !== null && (
            <Chip size="sm" variant="soft" color="accent" className="mt-1 justify-self-start">
              <MailIcon className="size-3.5" />
              {t.savedTab.reminderOn}
            </Chip>
          )}
        </div>
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] content-start gap-3">
        <div className="flex gap-2">
          <EventActions event={event} className="flex-1" />
          <remover.Form method="post" action="/saved">
            <input type="hidden" name="intent" value="remove" />
            <input type="hidden" name="eventId" value={event.id} />
            <Button type="submit" isIconOnly variant="ghost" aria-label={t.savedTab.remove} className="size-12.5 min-w-12.5 rounded-control border border-border text-muted">
              <TrashIcon className="size-5" />
            </Button>
          </remover.Form>
        </div>

        {!past && (
          <Button variant="secondary" size="lg" fullWidth className="h-12.5" onPress={() => setRemindersOpen(true)} aria-haspopup="dialog">
            <BellIcon className="size-4" />
            {t.savedTab.remindMe}
          </Button>
        )}
        {/* A window of its own: the cards below stay where they are. */}
        <Modal.Backdrop isOpen={remindersOpen && !past} onOpenChange={setRemindersOpen}>
          <Modal.Container placement="center" className="p-4">
            <Modal.Dialog className="grid w-full max-w-md gap-4 rounded-card p-4">
              <div className="grid gap-0.5 pr-10">
                <Modal.Heading className="text-lg font-bold tracking-tight">{t.savedTab.remindMe}</Modal.Heading>
                <p className="line-clamp-2 text-sm leading-snug text-muted">{event.title}</p>
              </div>
              <Modal.CloseTrigger aria-label={t.map.close} />
              <AddToCalendar saved={saved} firstSendDay={firstSendDay} />
            </Modal.Dialog>
          </Modal.Container>
        </Modal.Backdrop>
      </div>
    </article>
  );
}
