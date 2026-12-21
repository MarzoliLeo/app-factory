import { startDayOnly } from "../../../models/data-source";
import { hasExactPlace } from "../../../models/event-gaps";
import type { EventListing } from "../../../models/event-listing";
import { useLocale, useMessages } from "../../../hooks/use-messages";
import { useToday } from "../../../hooks/use-today";
import { formatAlternatives, formatDay, formatDaysAway, formatKm, formatList, formatWeekdayDay } from "../../../i18n/format";
import { CalendarIcon, ClockIcon, PeopleIcon, PinIcon, StarIcon, TicketIcon } from "../../icons";
import { TravelIcon, useApproximateDistance, useTravelText } from "../event-card/travel";
import { Fact } from "./fact";
import { MissingDetails } from "./missing-details";

/** The facts of an open event, one row each: what the source leaves out (if anything), when, where, how to get there, with whom, how established. */
export function EventFacts({ event }: { event: EventListing }) {
  const t = useMessages();
  const locale = useLocale();
  const today = useToday();
  const travelText = useTravelText(event.travel);

  const approximateDistance = useApproximateDistance(event.distanceKm);
  const exactPlace = hasExactPlace(event);
  const when = useDates(event);
  const company = formatAlternatives(
    event.suggestedCompany.map((c) => t.company[c]),
    locale,
  );
  const place = event.venueName ?? event.address;

  return (
    <ul className="divide-y divide-separator border-y border-separator">
      <MissingDetails event={event} />
      <Fact icon={<CalendarIcon />} note={event.ongoing ? null : formatDaysAway(event.nextDay, today, locale)}>
        {when}
      </Fact>
      {event.openingHours && <Fact icon={<ClockIcon />}>{event.openingHours}</Fact>}
      {event.admission && (
        <Fact icon={<TicketIcon />} note={event.admission.prices}>
          {t.admission[event.admission.kind]}
        </Fact>
      )}
      {place && (
        <Fact icon={<PinIcon />} note={event.venueName ? event.address : null}>
          {place}
        </Fact>
      )}
      <Fact
        icon={<TravelIcon mode={event.travel.mode} />}
        note={exactPlace ? t.distanceFrom(formatKm(event.distanceKm, locale)) : t.fromTheCentre}
      >
        {exactPlace ? travelText : approximateDistance}
      </Fact>
      {company && <Fact icon={<PeopleIcon />}>{t.companyLine(company)}</Fact>}
      {event.edition && <Fact icon={<StarIcon />}>{t.edition(event.edition)}</Fact>}
    </ul>
  );
}

/** One day, a period or, when the source gives no duration, just the days on its calendar. */
function useDates({ firstDay, lastDay, days, nextDay, source }: EventListing): string {
  const t = useMessages();
  const locale = useLocale();
  if (startDayOnly(source.provider)) {
    const toCome = days.length > 0 ? days.filter((day) => day >= nextDay) : [nextDay];
    return t.scheduled(formatList(toCome.map((day) => formatWeekdayDay(day, locale)), locale));
  }
  if (firstDay === lastDay) return formatWeekdayDay(firstDay, locale);
  return t.dateRange(formatDay(firstDay, locale), formatDay(lastDay, locale));
}
