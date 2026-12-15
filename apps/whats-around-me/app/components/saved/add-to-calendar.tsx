import { useEffect, useState } from "react";
import { Description, Label, Switch } from "@heroui/react";
import { useFetcher } from "react-router";

import { useLocale, useMessages } from "../../hooks/use-messages";
import { formatWeekdayDay } from "../../i18n/format";
import { calendarEntry, outlookLink } from "../../models/calendar-entry";
import { reminderDay } from "../../models/reminder-day";
import type { SavedEvent } from "../../models/saved-event";
import { ArrowRightIcon, ExternalIcon, MailIcon, OutlookCalendarLogo } from "../icons";
import { PhoneCalendarIcon } from "./phone-calendar-icon";

type Props = {
  saved: SavedEvent;
  /** The first day a reminder email can still go out: tells when it will arrive, or that it is too late. */
  firstSendDay: string;
};

/**
 * "Remind me": three ways to be reminded, each with one line on what happens when you tap it.
 * The phone's calendar (on iPhone it opens "Add to Calendar"), Outlook on the web, or an email the morning before.
 */
export function AddToCalendar({ saved, firstSendDay }: Props) {
  const t = useMessages();
  const locale = useLocale();
  const reminder = useFetcher();
  const isIphone = useIsIphone();

  // While the request runs, show what was asked for.
  const pending = reminder.formData?.get("intent");
  const reminderOn = pending ? pending === "remind" : saved.reminder;
  const sendOn = reminderDay(saved.day, firstSendDay);
  const tooLate = sendOn === null;
  const reminderHint = tooLate
    ? t.savedTab.emailReminderTooLate
    : reminderOn
      ? t.savedTab.emailReminderOn(formatWeekdayDay(sendOn, locale))
      : t.savedTab.emailReminderHint;

  function toggleReminder(on: boolean) {
    reminder.submit({ intent: on ? "remind" : "forget", eventId: saved.event.id }, { method: "post", action: "/saved" });
  }

  return (
    <div className="date-panel grid divide-y divide-separator overflow-hidden rounded-control border border-border">
      <a href={`/saved/${encodeURIComponent(saved.event.id)}/calendar.ics`} className={rowClass}>
        <PhoneCalendarIcon day={saved.day} />
        <RowText title={isIphone ? t.savedTab.iphoneCalendar : t.savedTab.phoneCalendar} hint={t.savedTab.phoneCalendarHint} />
        <ArrowRightIcon className="size-4 shrink-0 text-muted" />
      </a>

      <a href={outlookLink(calendarEntry(saved))} target="_blank" rel="noopener noreferrer" className={rowClass}>
        <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-xl bg-white shadow-surface">
          <OutlookCalendarLogo className="size-7" />
        </span>
        <RowText title={t.savedTab.outlook} hint={t.savedTab.outlookHint} />
        <ExternalIcon className="size-4 shrink-0 text-muted" />
      </a>

      {/* Too late: the reminder can only be turned off (if it was on), never on.
          Only Switch.Content reacts to taps, so the drawn switch is inside it, and its ::after covers the whole row. */}
      <Switch
        isSelected={reminderOn}
        onChange={toggleReminder}
        isDisabled={tooLate && !reminderOn}
        className="relative grid w-full [--switch-control-bg:var(--border-strong)] grid-cols-[2.5rem_minmax(0,1fr)] gap-x-3 gap-y-0.5 px-3 py-3 data-[disabled=true]:opacity-75"
      >
        <span aria-hidden className="row-span-2 grid size-10 place-items-center rounded-xl bg-accent-soft text-accent-soft-foreground">
          <MailIcon className="size-5" />
        </span>
        <Switch.Content className="static flex items-center justify-between gap-3 after:absolute after:inset-0">
          <Label className="text-sm font-semibold">{t.savedTab.emailReminder}</Label>
          <Switch.Control className="z-10">
            <Switch.Thumb />
          </Switch.Control>
        </Switch.Content>
        <Description className="ps-0! text-xs leading-snug">{reminderHint}</Description>
      </Switch>
    </div>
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
