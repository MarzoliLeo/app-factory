import { useLocale, useMessages } from "../../../hooks/use-messages";
import { dayParts } from "../../../i18n/format";

type Props = {
  day: string;
  /** The day is the last one ("until 6 Jan"), for events already running. */
  until?: boolean;
};

/** The brown "tourist sign" with the next day the event is on, or the day it ends. */
export function DateSign({ day, until = false }: Props) {
  const t = useMessages();
  const { dayOfMonth, monthShort } = dayParts(day, useLocale());
  return (
    <div className="flex flex-col items-center self-start rounded-control bg-sign py-1.5 leading-none text-on-sign">
      {until && <span className="mb-1 text-[0.55rem] font-bold tracking-wider text-on-sign-muted uppercase">{t.until}</span>}
      <span className="text-2xl font-extrabold">{dayOfMonth}</span>
      <span className="mt-0.5 text-[0.65rem] font-bold tracking-wider text-on-sign-muted uppercase">{monthShort}</span>
    </div>
  );
}
