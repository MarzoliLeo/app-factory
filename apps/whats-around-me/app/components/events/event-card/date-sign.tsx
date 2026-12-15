import { useLocale, useMessages } from "../../../hooks/use-messages";
import { dayParts } from "../../../i18n/format";

type Props = {
  day: string;
  /** The day is the last one ("until 6 Jan"), for events already running. */
  until?: boolean;
};

/**
 * The date as a brown tourist road sign with its white inner line: the app's one strong mark.
 * Month on top, the day large; or the day an event ends.
 */
export function DateSign({ day, until = false }: Props) {
  const t = useMessages();
  const { dayOfMonth, monthShort } = dayParts(day, useLocale());
  return (
    <div className="w-14.5 shrink-0 self-start rounded-lg bg-sign p-[3px] leading-none text-on-sign">
      <div className="flex min-h-15 flex-col items-center justify-center gap-0.5 rounded-[5px] border-[1.5px] border-on-sign py-1.5">
        {until && <span className="text-[0.7rem] font-semibold">{t.until}</span>}
        <span className="text-[0.8125rem] font-semibold">{monthShort}</span>
        <span className="date-sign-day text-[1.6875rem] font-extrabold tabular-nums">{dayOfMonth}</span>
      </div>
    </div>
  );
}
