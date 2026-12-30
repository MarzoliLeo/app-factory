import { useDeferredValue, useState } from "react";
import { Link, useNavigationType } from "react-router";

import { daysOf, type DayRange } from "../../models/day-range";
import type { EventOutline } from "../../models/event-listing";
import type { Plan } from "../../models/plan";
import { isOnDay } from "../../models/event-schedule";
import { useGrowingList } from "../../hooks/use-event-contents";
import { useLocale, useMessages } from "../../hooks/use-messages";
import { useOpenEvent } from "../../hooks/use-open-event";
import { dayParts, formatDayRange } from "../../i18n/format";
import type { Locale } from "../../i18n/messages";
import { ChevronDownIcon } from "../icons";
import { InfoTip } from "../info-tip";
import { goldBrownButton } from "../plans/gold";
import { GoldLink, PRO_FROM_SIGN_UP } from "../plans/gold-link";
import { cardGrid } from "../ui/card-grid";
import { BackToTop } from "./back-to-top";
import { DayFilter } from "./day-filter";
import { EventCard } from "./event-card/event-card";
import { PlaceholderCards } from "./searching-state";
import { EventDetails } from "./event-details/event-details";

type Props = {
  placeName: string;
  /** "12–14 Dec" when the visitor picked dates. */
  datesLabel: string | null;
  /** The dates the visitor picked, or null. */
  chosenRange: DayRange | null;
  /** Only some kinds of event were asked for. */
  filtered: boolean;
  /** All of them: the first ones whole, the others in outline until they are about to be seen. */
  events: EventOutline[];
  /** Ids of the events the signed-in user saved. */
  savedIds: string[];
  hiddenCount: number;
  /** The visitor's plan: how to see the hidden ones. */
  plan: Plan;
  incomplete: boolean;
  /** Without the cards rising one after the other: for a list seen a moment ago. */
  atOnce: boolean;
};

/** The cards drawn first when the page opens from a tab: about three screens of a phone. The others follow at once. */
const FIRST_CARDS = 12;
/** The results under the search bar: heading, cards, and how to see the others when the plan hides some. */
export function EventList({ placeName, datesLabel, chosenRange, filtered, events, savedIds, hiddenCount, plan, incomplete, atOnce }: Props) {
  const t = useMessages();
  const locale = useLocale();
  const days = chosenRange ? daysOf(chosenRange) : [];
  const canPickDay = days.length > 1 && events.length > 0;
  const [day, setDay] = useState<string | null>(null);
  const [panelOpen, setPanelOpen] = useState(false);
  // A picked day: everything on that day, nearest first. Otherwise the events with a date, then those already running.
  const all = day ? events.filter((event) => isOnDay(event, day)).sort(featuredThenNearest) : events;
  const { ready, more, end } = useGrowingList(all);
  const shown = day ? ready : ready.filter((event) => event.featured || !event.ongoing);
  const ongoing = day ? [] : ready.filter((event) => event.ongoing && !event.featured);
  const { openEvent, closeEvent } = useOpenEvent(events);
  // Hundreds of cards take a phone up to a second: the first ones appear, the rest is drawn right after. Not when going
  // back, where the browser needs the whole list to return to the same point.
  const whole = useDeferredValue(true, useNavigationType() === "POP");
  const now = <T,>(list: T[], before: number) => (whole ? list : list.slice(0, Math.max(0, FIRST_CARDS - before)));
  // A plan may show only the first events: the heading counts them all.
  const total = day ? all.length : events.length + hiddenCount;

  function selectDay(next: string | null) {
    setDay(next);
    setPanelOpen(false);
  }

  return (
    <section aria-labelledby="results-heading" data-at-once={atOnce || undefined} className="event-list grid grid-cols-[minmax(0,1fr)] gap-4">
      <div className="animate-fade-in flex flex-wrap items-center gap-x-3 gap-y-1 pt-1">
        <h2 id="results-heading" className="text-[1.625rem] leading-tight font-extrabold tracking-tight text-balance md:text-[2rem]">
          {total > 0 ? t.resultsHeading(total, placeName) : t.nearHeading(placeName)}
        </h2>
        {canPickDay && (
          <button
            type="button"
            onClick={() => setPanelOpen((open) => !open)}
            aria-expanded={panelOpen}
            aria-controls="day-filter"
            aria-label={`${t.dayFilter.label}: ${day ? dayLabel(day, locale) : datesLabel}`}
            className="inline-flex min-h-11 items-center gap-1 rounded-lg font-semibold text-accent-soft-foreground"
          >
            {day ? dayLabel(day, locale) : datesLabel}
            <ChevronDownIcon className={`size-4 transition-transform ${panelOpen ? "rotate-180" : ""}`} />
          </button>
        )}
      </div>
      {panelOpen && (
        <DayFilter
          days={days}
          countOn={(d) => events.filter((event) => isOnDay(event, d)).length}
          selected={day}
          onSelect={selectDay}
          onClose={() => setPanelOpen(false)}
        />
      )}
      {incomplete && <p className="text-sm text-warning-soft-foreground">{t.someSourcesFailed}</p>}
      {events.length === 0 && <p className="text-muted">{filtered ? t.filter.none : datesLabel ? t.noEventsInRange : t.noEvents}</p>}
      {shown.length > 0 && (
        <div className={cardGrid}>
          {now(shown, 0).map((event, index) => (
            <EventCard
              key={`${day ?? "all"}:${event.id}`}
              event={event}
              day={day ?? event.nextDay}
              index={Math.min(index, FIRST_CARDS)}
              saved={savedIds.includes(event.id)}
              showEnd={!day && event.ongoing}
            />
          ))}
        </div>
      )}
      {ongoing.length > 0 && (
        <h3 className="animate-fade-in mt-4 flex items-center gap-1 text-lg font-bold tracking-tight">
          {t.ongoingHeading}
          <InfoTip label={t.ongoingInfoLabel}>{t.ongoingInfo}</InfoTip>
        </h3>
      )}
      {ongoing.length > 0 && (
        <div className={cardGrid}>
          {now(ongoing, shown.length).map((event, index) => (
            <EventCard
              key={`ongoing:${event.id}`}
              event={event}
              day={event.nextDay}
              index={Math.min(shown.length + index, FIRST_CARDS)}
              saved={savedIds.includes(event.id)}
              showEnd
            />
          ))}
        </div>
      )}
      {more && whole && (
        <div ref={end}>
          <PlaceholderCards />
        </div>
      )}
      {hiddenCount > 0 && <MoreEvents hiddenCount={hiddenCount} plan={plan} index={events.length} />}
      <BackToTop />
      <EventDetails event={openEvent} saved={openEvent !== null && savedIds.includes(openEvent.id)} onClose={closeEvent} />
    </section>
  );
}

/** "dom 13 dic". */
function dayLabel(day: string, locale: Locale): string {
  return `${dayParts(day, locale).weekdayShort} ${formatDayRange(day, day, locale)}`;
}

function featuredThenNearest(a: EventOutline, b: EventOutline): number {
  return Number(b.featured ?? false) - Number(a.featured ?? false) || a.distanceKm - b.distanceKm;
}

/** What the visitor's plan hides, and the next step to see it: an account, or Pro (which starts with an account). */
function MoreEvents({ hiddenCount, plan, index }: { hiddenCount: number; plan: Plan; index: number }) {
  const t = useMessages();
  const anonymous = plan === "anonymous";
  return (
    <aside
      className="event-card gold-frame gold-tint mt-4 grid gap-5 rounded-card p-6 md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:gap-10 md:px-8 md:py-7"
      style={{ "--index": index } as React.CSSProperties}
    >
      <div className="grid gap-1.5">
        <h3 className="text-[1.375rem] leading-tight font-extrabold tracking-tight text-balance md:text-2xl">{t.plans.moreTitle(hiddenCount)}</h3>
        <p className="max-w-prose text-pretty text-muted">{anonymous ? t.plans.signUpBody : t.plans.moreBody}</p>
      </div>
      {anonymous ? (
        <div className="grid gap-3 text-center">
          <Link to="/sign-up" className={goldBrownButton}>
            {t.showMoreCta}
          </Link>
          <GoldLink to={PRO_FROM_SIGN_UP}>{t.plans.goPro}</GoldLink>
        </div>
      ) : (
        <Link to="/plans" className={goldBrownButton}>
          <span aria-hidden className="gold-star size-5" />
          {t.plans.moreCta}
        </Link>
      )}
    </aside>
  );
}
