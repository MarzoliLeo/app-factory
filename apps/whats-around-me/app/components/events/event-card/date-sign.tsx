import { useLocale } from "../../../hooks/use-messages";
import { dayParts } from "../../../i18n/format";

/** The brown "tourist sign" with the next day the event is on. */
export function DateSign({ day }: { day: string }) {
  const { dayOfMonth, monthShort } = dayParts(day, useLocale());
  return (
    <div className="flex flex-col items-center self-start rounded-control bg-sign py-1.5 leading-none text-on-sign">
      <span className="text-2xl font-extrabold">{dayOfMonth}</span>
      <span className="mt-0.5 text-[0.65rem] font-bold tracking-wider text-on-sign-muted uppercase">{monthShort}</span>
    </div>
  );
}
