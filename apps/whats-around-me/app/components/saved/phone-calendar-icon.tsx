import { useLocale } from "../../hooks/use-messages";
import { dayParts } from "../../i18n/format";

/** A calendar page showing the saved day, like the phone's own calendar app: weekday on top, day below. */
export function PhoneCalendarIcon({ day }: { day: string }) {
  const locale = useLocale();
  const { weekdayShort, dayOfMonth } = dayParts(day, locale);
  return (
    <span
      aria-hidden
      className="grid size-10 shrink-0 grid-rows-[0.9rem_1fr] overflow-hidden rounded-control border border-line bg-white text-center shadow-sm"
    >
      <span className="bg-[#e5372b] text-[0.55rem] leading-[0.9rem] font-bold tracking-wide text-white uppercase">{weekdayShort}</span>
      <span className="text-lg leading-[1.55rem] font-extrabold text-[#1c1c1e]">{dayOfMonth}</span>
    </span>
  );
}
