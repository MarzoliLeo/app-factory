import { useState } from "react";
import { Button, Chip } from "@heroui/react";
import { useFetcher } from "react-router";

import { useLocale, useMessages } from "../../hooks/use-messages";
import { eventKind } from "../../i18n/event-kind";
import { formatHour, formatList, formatWeekdayDay } from "../../i18n/format";
import { eventGaps } from "../../models/event-gaps";
import type { ListedSavedEvent } from "../../models/saved-event";
import { isStillToCome, reminderDay, type LocalHour } from "../../models/reminder-time";
import { DateSign } from "../events/event-card/date-sign";
import { besideSign, EventCover } from "../events/event-card/event-cover";
import { EventActions } from "../events/event-card/event-actions";
import { BellIcon, MailIcon, StarIcon, TrashIcon } from "../icons";
import { ReviewWindow } from "../reviews/review-window";
import { ReminderWindow } from "./reminder-window";

type Props = {
  saved: ListedSavedEvent;
  /** The visitor's day and hour: a past event has no calendar or reminder any more. */
  now: LocalHour;
  signature: string | null;
  /** Position in the list, used to stagger the entrance animation. */
  index: number;
};

/**
 * A saved event: the day the user plans to go, where, and what they can do with it.
 * The card takes two rows of the list's grid (subgrid): the event and its buttons. Cards side by side share those rows,
 * so the buttons line up even when one title is longer.
 */
export function SavedEventCard({ saved, now, signature, index }: Props) {
  const t = useMessages();
  const locale = useLocale();
  const gaps = eventGaps(saved.event).map((gap) => t.gap[gap]);
  const remover = useFetcher();
  const [remindersOpen, setRemindersOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);
  const { event } = saved;
  const past = saved.day < now.day;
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
          {saved.reminder && isStillToCome(saved.day, saved.reminder, now) && (
            <Chip size="sm" variant="soft" color="accent" className="mt-1 justify-self-start">
              <MailIcon className="size-3.5" />
              {t.savedTab.reminderOn(t.savedTab.atHour(formatWeekdayDay(reminderDay(saved.day, saved.reminder), locale), formatHour(saved.reminder.hour)))}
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

        {past ? (
          <Button variant="secondary" size="lg" fullWidth className="h-12.5" onPress={() => setReviewOpen(true)} aria-haspopup="dialog">
            <StarIcon className={`size-4 ${saved.review ? "fill-current" : ""}`} />
            {saved.review ? t.reviews.change : t.reviews.write}
          </Button>
        ) : (
          <Button variant="secondary" size="lg" fullWidth className="h-12.5" onPress={() => setRemindersOpen(true)} aria-haspopup="dialog">
            <BellIcon className="size-4" />
            {t.savedTab.remindMe}
          </Button>
        )}
        <ReviewWindow event={event} mine={saved.review} signature={signature} isOpen={reviewOpen} onOpenChange={setReviewOpen} />
        <ReminderWindow saved={saved} now={now} isOpen={remindersOpen && !past} onOpenChange={setRemindersOpen} />
      </div>
    </article>
  );
}
