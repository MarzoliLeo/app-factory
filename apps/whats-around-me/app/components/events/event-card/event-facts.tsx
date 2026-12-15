import type { EventListing } from "../../../models/event-listing";
import { useLocale, useMessages } from "../../../hooks/use-messages";
import { formatAlternatives, formatDay, formatKm } from "../../../i18n/format";
import { CalendarIcon, ClockIcon, PeopleIcon, StarIcon } from "../../icons";
import { TravelIcon, useTravelText } from "./travel";

/** The readable facts in an open card: how to get there, when, with whom, how established. */
export function EventFacts({ event }: { event: EventListing }) {
  const t = useMessages();
  const locale = useLocale();
  const travelText = useTravelText(event.travel);

  const when =
    event.firstDay === event.lastDay
      ? formatDay(event.firstDay, locale)
      : t.dateRange(formatDay(event.firstDay, locale), formatDay(event.lastDay, locale));
  const company = formatAlternatives(
    event.suggestedCompany.map((c) => t.company[c]),
    locale,
  );

  return (
    <ul className="grid gap-2 border-t border-border pt-3 text-sm leading-snug">
      <Fact icon={<TravelIcon mode={event.travel.mode} />}>
        <strong>{travelText}</strong> {t.fromYou} ({formatKm(event.distanceKm, locale)})
      </Fact>
      <Fact icon={<CalendarIcon />}>{when}</Fact>
      {event.openingHours && <Fact icon={<ClockIcon />}>{event.openingHours}</Fact>}
      <Fact icon={<PeopleIcon />}>{t.companyLine(company)}</Fact>
      {event.edition && <Fact icon={<StarIcon />}>{t.edition(event.edition)}</Fact>}
    </ul>
  );
}

function Fact({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <li className="grid grid-cols-[1.25rem_1fr] gap-2">
      <span className="mt-0.5 text-accent-soft-foreground">{icon}</span>
      <span>{children}</span>
    </li>
  );
}
