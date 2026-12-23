import { useEffect, useState } from "react";
import { Description, Label, Modal, Switch } from "@heroui/react";
import { useFetcher } from "react-router";

import { useLocale, useMessages } from "../../hooks/use-messages";
import { formatHour, formatWeekdayDay } from "../../i18n/format";
import { calendarEntry, outlookLink } from "../../models/calendar-entry";
import { reminderDay, suggestedTime, writeReminderTime, type LocalHour, type ReminderTime } from "../../models/reminder-time";
import type { ListedSavedEvent } from "../../models/saved-event";
import { DateSign } from "../events/event-card/date-sign";
import { ArrowRightIcon, ExternalIcon, MailIcon, OutlookCalendarLogo } from "../icons";
import { PhoneCalendarIcon } from "./phone-calendar-icon";
import { ReminderTimeField } from "./reminder-time-field";

type Props = {
  saved: ListedSavedEvent;
  now: LocalHour;
  isOpen: boolean;
  onOpenChange: (open: boolean) => void;
};

/** "Remind me", in a window of its own: which event, when to be reminded, and the ways to be. */
export function ReminderWindow({ saved, now, isOpen, onOpenChange }: Props) {
  const t = useMessages();
  const { event, day } = saved;
  const place = [event.venueName, event.address].filter(Boolean).join(", ");
  return (
    <Modal.Backdrop isOpen={isOpen} onOpenChange={onOpenChange}>
      <Modal.Container placement="center" className="p-4">
        <Modal.Dialog className="grid max-h-[calc(100dvh-2rem)] w-full max-w-md gap-5 overflow-y-auto rounded-card p-4">
          <Modal.Heading className="pr-10 text-lg font-bold tracking-tight">{t.savedTab.remindMe}</Modal.Heading>
          <Modal.CloseTrigger aria-label={t.map.close} />
          <div className="flex items-center gap-3">
            <DateSign day={day} />
            <div className="grid min-w-0 gap-0.5">
              <p className="line-clamp-2 leading-snug font-bold text-pretty">{event.title}</p>
              {place && <p className="truncate text-sm text-muted">{place}</p>}
              {event.openingHours && <p className="truncate text-sm text-muted">{event.openingHours}</p>}
            </div>
          </div>
          <Choices saved={saved} now={now} />
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}

/** The time, then the three ways: our email, the phone's calendar (on iPhone "Add to Calendar") and Outlook on the web. */
function Choices({ saved, now }: Pick<Props, "saved" | "now">) {
  const t = useMessages().savedTab;
  const locale = useLocale();
  const reminder = useFetcher();
  const isIphone = useIsIphone();
  // Null when it is too late for any reminder: then there is no time to choose, only a calendar to add it to.
  const [time, setTime] = useState(() => saved.reminder ?? suggestedTime(saved.day, now));

  // While the request runs, show what was asked for.
  const pending = reminder.formData?.get("intent");
  const reminderOn = pending ? pending === "remind" : saved.reminder !== null;
  const when = time && t.atHour(formatWeekdayDay(reminderDay(saved.day, time), locale), formatHour(time.hour));

  function send(intent: "remind" | "forget", time: ReminderTime | null) {
    reminder.submit({ intent, eventId: saved.event.id, ...(time && writeReminderTime(time)) }, { method: "post", action: "/saved" });
  }

  function changeTime(next: ReminderTime) {
    setTime(next);
    // Already on: the email moves with the time, without turning it off and on again.
    if (reminderOn) send("remind", next);
  }

  return (
    <>
      {time && <ReminderTimeField eventDay={saved.day} now={now} value={time} onChange={changeTime} />}

      <div className="grid divide-y divide-separator overflow-hidden rounded-control border border-border">
        {/* Only Switch.Content reacts to taps, so the drawn switch is inside it, and its ::after covers the whole row. */}
        <Switch
          isSelected={reminderOn}
          onChange={(on) => send(on ? "remind" : "forget", time)}
          isDisabled={!time && !reminderOn}
          className="relative grid w-full [--switch-control-bg:var(--border-strong)] grid-cols-[2.5rem_minmax(0,1fr)] gap-x-3 gap-y-0.5 px-3 py-3 data-[disabled=true]:opacity-75"
        >
          <span aria-hidden className="row-span-2 grid size-10 place-items-center rounded-xl bg-accent-soft text-accent-soft-foreground">
            <MailIcon className="size-5" />
          </span>
          <Switch.Content className="static flex items-center justify-between gap-3 after:absolute after:inset-0">
            <Label className="text-sm font-semibold">{t.emailReminder}</Label>
            <Switch.Control className="z-10">
              <Switch.Thumb />
            </Switch.Control>
          </Switch.Content>
          <Description className="ps-0! text-xs leading-snug">
            {when === null ? t.emailReminderTooLate : reminderOn ? t.emailReminderOn(when) : t.emailReminderHint(when)}
          </Description>
        </Switch>

        <a href={time ? `${saved.calendarUrl}&${new URLSearchParams(writeReminderTime(time))}` : saved.calendarUrl} className={rowClass}>
          <PhoneCalendarIcon day={saved.day} />
          <RowText title={isIphone ? t.iphoneCalendar : t.phoneCalendar} hint={time ? t.phoneCalendarHint : t.phoneCalendarNoAlert} />
          <ArrowRightIcon className="size-4 shrink-0 text-muted" />
        </a>

        <a href={outlookLink(calendarEntry(saved))} target="_blank" rel="noopener noreferrer" className={rowClass}>
          <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-xl bg-white shadow-surface">
            <OutlookCalendarLogo className="size-7" />
          </span>
          <RowText title={t.outlook} hint={t.outlookHint} />
          <ExternalIcon className="size-4 shrink-0 text-muted" />
        </a>
      </div>
    </>
  );
}

const rowClass = "flex items-center gap-3 px-3 py-3 transition-colors hover:bg-surface-secondary";

function RowText({ title, hint }: { title: string; hint: string }) {
  return (
    <span className="grid min-w-0 flex-1 gap-0.5">
      <span className="text-sm font-semibold">{title}</span>
      <span className="text-xs leading-snug text-muted">{hint}</span>
    </span>
  );
}

/** Known after the page loads (the server cannot see the device), so the first render is the same everywhere. */
function useIsIphone(): boolean {
  const [isIphone, setIsIphone] = useState(false);
  useEffect(() => setIsIphone(/iPhone|iPad|iPod/.test(navigator.userAgent)), []);
  return isIphone;
}
