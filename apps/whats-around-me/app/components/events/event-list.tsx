import { useState } from "react";
import { Link } from "react-router";

import { daysOf, type DayRange } from "../../models/day-range";
import type { EventListing } from "../../models/event-listing";
import { isOnDay } from "../../models/event-schedule";
import { useLocale, useMessages } from "../../hooks/use-messages";
import { dayParts, formatDayRange } from "../../i18n/format";
import type { Locale } from "../../i18n/messages";
import { ChevronDownIcon } from "../icons";
import { InfoTip } from "../info-tip";
import { DayFilter } from "./day-filter";
import { EventCard } from "./event-card/event-card";

type Props = {
  placeName: string;
  /** "12–14 Dec" when the visitor picked dates. */
  datesLabel: string | null;
  /** The dates the visitor picked, or null. */
  chosenRange: DayRange | null;
  events: EventListing[];
  /** Ids of the events the signed-in user saved. */
  savedIds: string[];
  hiddenCount: number;
  incomplete: boolean;
};

/** The results under the search bar: heading, cards, and the sign-up teaser when there are more. */
export function EventList({ placeName, datesLabel, chosenRange, events, savedIds, hiddenCount, incomplete }: Props) {
  const t = useMessages();
  const locale = useLocale();
  const days = chosenRange ? daysOf(chosenRange) : [];
  const canPickDay = days.length > 1 && events.length > 0;
  const [day, setDay] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  // A picked day: everything on that day, nearest first. Otherwise the events with a date, then those already running.
  const shown = day ? events.filter((event) => isOnDay(event, day)).sort(byDistance) : events.filter((event) => !event.ongoing);
  const ongoing = day ? [] : events.filter((event) => event.ongoing);

  function selectDay(next: string | null) {
    setDay(next);
    setPanelOpen(false);
  }

  return (
    <section aria-labelledby="results-heading" className="grid grid-cols-[minmax(0,1fr)] gap-3">
      <h2 id="results-heading" className="animate-fade-in text-base font-extrabold">
        {t.nearHeading(placeName)}
        {datesLabel && <span className="font-semibold text-ink-muted"> · </span>}
        {datesLabel && !canPickDay && <span className="font-semibold text-ink-muted">{datesLabel}</span>}
        {canPickDay && (
          <button
            type="button"
            onClick={() => setPanelOpen((open) => !open)}
            aria-expanded={panelOpen}
            aria-controls="day-filter"
            className={`inline-flex items-center gap-0.5 rounded-control px-1 font-semibold underline decoration-dotted underline-offset-4 transition-colors ${
              day || panelOpen ? "bg-accent-soft text-accent-ink" : "text-ink-muted hover:text-accent-ink"
            }`}
          >
            {day ? dayLabel(day, locale) : datesLabel}
            <ChevronDownIcon className={`size-4 transition-transform ${panelOpen ? "rotate-180" : ""}`} />
          </button>
        )}
      </h2>
      {panelOpen && (
        <DayFilter
          days={days}
          countOn={(d) => events.filter((event) => isOnDay(event, d)).length}
          selected={day}
          onSelect={selectDay}
          onClose={() => setPanelOpen(false)}
        />
      )}
      {incomplete && <p className="text-sm text-warning-ink">{t.someSourcesFailed}</p>}
      {events.length === 0 && <p className="text-ink-muted">{datesLabel ? t.noEventsInRange : t.noEvents}</p>}
      {shown.map((event, index) => (
        <EventCard
          key={`${day ?? "all"}:${event.id}`}
          event={event}
          day={day ?? event.nextDay}
          index={index}
          saved={savedIds.includes(event.id)}
        />
      ))}
      {ongoing.length > 0 && (
        <h3 className="animate-fade-in relative z-10 mt-2 flex items-center gap-1 text-sm font-extrabold text-ink-muted">
          {t.ongoingHeading}
          <InfoTip label={t.ongoingInfoLabel}>{t.ongoingInfo}</InfoTip>
        </h3>
      )}
      {ongoing.map((event, index) => (
        <EventCard
          key={`ongoing:${event.id}`}
          event={event}
          day={event.nextDay}
          index={shown.length + index}
          saved={savedIds.includes(event.id)}
          showEnd
        />
      ))}
      {hiddenCount > 0 && <SignUpTeaser hiddenCount={hiddenCount} index={events.length} />}
    </section>
  );
}

/** "dom 13 dic". */
function dayLabel(day: string, locale: Locale): string {
  return `${dayParts(day, locale).weekdayShort} ${formatDayRange(day, day, locale)}`;
}

function byDistance(a: EventListing, b: EventListing): number {
  return a.distanceKm - b.distanceKm;
}

function SignUpTeaser({ hiddenCount, index }: { hiddenCount: number; index: number }) {
  const t = useMessages();
  return (
    <aside
      className="event-card grid gap-2 rounded-card border border-dashed border-line-strong p-4"
      style={{ "--index": index } as React.CSSProperties}
    >
      <h3 className="font-extrabold">{t.showMoreTitle(hiddenCount)}</h3>
      <p className="text-sm text-ink-muted">{t.showMoreBody}</p>
      <Link to="/sign-up" className="justify-self-start rounded-control bg-accent px-4 py-2 text-sm font-bold text-on-accent">
        {t.showMoreCta}
      </Link>
    </aside>
  );
}
