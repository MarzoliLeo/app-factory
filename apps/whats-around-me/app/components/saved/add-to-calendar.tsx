import { useEffect, useState } from "react";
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
  // Too late: it can only be turned off (if it was on), never on.
  const tooLate = sendOn === null;
  const reminderHint = tooLate
    ? t.savedTab.emailReminderTooLate
    : reminderOn
      ? t.savedTab.emailReminderOn(formatWeekdayDay(sendOn, locale))
      : t.savedTab.emailReminderHint;

  return (
    <div className="date-panel grid divide-y divide-line overflow-hidden rounded-card border border-line bg-background">
      <a href={`/saved/${encodeURIComponent(saved.event.id)}/calendar.ics`} className={rowClass}>
        <PhoneCalendarIcon day={saved.day} />
        <RowText title={isIphone ? t.savedTab.iphoneCalendar : t.savedTab.phoneCalendar} hint={t.savedTab.phoneCalendarHint} />
        <ArrowRightIcon className="size-4 shrink-0 text-ink-muted" />
      </a>

      <a href={outlookLink(calendarEntry(saved))} target="_blank" rel="noopener noreferrer" className={rowClass}>
        <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-control border border-line bg-white shadow-sm">
          <OutlookCalendarLogo className="size-7" />
        </span>
        <RowText title={t.savedTab.outlook} hint={t.savedTab.outlookHint} />
        <ExternalIcon className="size-4 shrink-0 text-ink-muted" />
      </a>

      <reminder.Form method="post" action="/saved">
        <input type="hidden" name="intent" value={reminderOn ? "forget" : "remind"} />
        <input type="hidden" name="eventId" value={saved.event.id} />
        <button
          type="submit"
          role="switch"
          aria-checked={reminderOn}
          disabled={tooLate && !reminderOn}
          className={`${rowClass} w-full text-left disabled:cursor-default disabled:opacity-60 disabled:hover:bg-transparent`}
        >
          <Tile active={reminderOn}>
            <MailIcon className="size-5" />
          </Tile>
          <RowText title={t.savedTab.emailReminder} hint={reminderHint} />
          <span aria-hidden className={`relative h-6 w-10 shrink-0 rounded-full transition-colors ${reminderOn ? "bg-accent" : "bg-line-strong"}`}>
            <span
              className={`absolute top-0.5 left-0.5 size-5 rounded-full bg-surface shadow-sm transition-transform ${reminderOn ? "translate-x-4" : ""}`}
            />
          </span>
        </button>
      </reminder.Form>
    </div>
  );
}

const rowClass = "flex items-center gap-3 px-3 py-3 transition-colors hover:bg-accent-soft/60";

function Tile({ active = false, children }: { active?: boolean; children: React.ReactNode }) {
  return (
    <span
      aria-hidden
      className={`grid size-10 shrink-0 place-items-center rounded-control transition-colors ${
        active ? "bg-accent text-on-accent" : "bg-accent-soft text-accent-ink"
      }`}
    >
      {children}
    </span>
  );
}

function RowText({ title, hint }: { title: string; hint: string }) {
  return (
    <span className="grid min-w-0 flex-1 gap-0.5">
      <span className="text-sm font-bold">{title}</span>
      <span className="text-xs leading-snug text-ink-muted">{hint}</span>
    </span>
  );
}

/** Known after the page loads (the server cannot see the device), so the first render is the same everywhere. */
function useIsIphone(): boolean {
  const [isIphone, setIsIphone] = useState(false);
  useEffect(() => setIsIphone(/iPhone|iPad|iPod/.test(navigator.userAgent)), []);
  return isIphone;
}
