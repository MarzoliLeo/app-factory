import { useLocale, useMessages } from "../../../hooks/use-messages";
import { dayParts } from "../../../i18n/format";

type Props = {
  day: string;
  /** The day is the last one ("until 6 Jan"), for events already running. */
  until?: boolean;
};

/** The date tile of a card, like a page of a desk calendar: month on top, the day large. Or the day an event ends. */
export function DateSign({ day, until = false }: Props) {
  const t = useMessages();
  const { dayOfMonth, monthShort } = dayParts(day, useLocale());
  return (
    <div className="flex flex-col items-center self-start rounded-xl bg-accent-soft px-1 py-2 leading-none text-accent-soft-foreground">
      {until && <span className="mb-1 text-[0.6rem] font-semibold">{t.until}</span>}
      <span className="text-[0.68rem] font-bold tracking-wide uppercase">{monthShort}</span>
      <span className="date-sign-day mt-1 text-2xl font-extrabold tabular-nums">{dayOfMonth}</span>
    </div>
  );
}
