import { useEffect, useRef, useState } from "react";
import { Form, useNavigate, useNavigation, useSearchParams } from "react-router";

import { useDeviceLocation } from "../../hooks/use-device-location";
import { useMessages } from "../../hooks/use-messages";
import type { DayRange } from "../../models/day-range";
import { ArrowRightIcon, CalendarIcon, CloseIcon, CrosshairIcon, SearchIcon } from "../icons";
import { Spinner } from "../spinner";
import { DateRangeChip } from "./date-range-chip";
import { DateRangePanel } from "./date-range-panel";
import { searchUrl, type SearchPlace } from "./search-url";

type Props = {
  defaultValue?: string;
  /** Dates picked for the current results, or null for the default window. */
  chosenRange: DayRange | null;
};

/**
 * The search bar: where (typed place or device position) and, optionally, when (calendar icon).
 * Every search navigates with a view transition, which animates the bar from the centre of the page to the top.
 */
export function LocationSearch({ defaultValue = "", chosenRange }: Props) {
  const t = useMessages();
  const navigate = useNavigate();
  const navigation = useNavigation();
  const [searchParams] = useSearchParams();
  const input = useRef<HTMLInputElement>(null);
  const [hasText, setHasText] = useState(defaultValue !== "");
  const [range, setRange] = useState(chosenRange);
  const [datesOpen, setDatesOpen] = useState(false);

  // After each search the page tells us which dates were really used.
  useEffect(() => setRange(chosenRange), [chosenRange?.from, chosenRange?.to]);

  const search = (place: SearchPlace, nextRange: DayRange | null) => navigate(searchUrl(place, nextRange), { viewTransition: true });
  const { state, requestLocation } = useDeviceLocation((latitude, longitude) => search({ latitude, longitude }, range));
  const busy = state === "locating" || navigation.state !== "idle";

  /** The place to search again when only the dates change: the typed text, or the position already in use. */
  function currentPlace(): SearchPlace | null {
    const text = input.current?.value.trim();
    if (text) return { text };
    const latitude = Number(searchParams.get("lat"));
    const longitude = Number(searchParams.get("lon"));
    return searchParams.has("lat") && Number.isFinite(latitude) && Number.isFinite(longitude) ? { latitude, longitude } : null;
  }

  function applyDates(nextRange: DayRange | null) {
    setRange(nextRange);
    setDatesOpen(false);
    const place = currentPlace();
    if (place) search(place, nextRange);
    else input.current?.focus(); // nothing to search yet: the dates wait for a place
  }

  function clearText() {
    if (!input.current) return;
    input.current.value = "";
    setHasText(false);
    input.current.focus();
  }

  return (
    <div className="location-search grid grid-cols-[minmax(0,1fr)] gap-2">
      <Form
        method="get"
        role="search"
        viewTransition
        className="flex items-center gap-1.5 rounded-control border border-line-strong bg-surface py-1.5 pr-1.5 pl-3 shadow-sm transition-colors focus-within:border-accent"
      >
        <label htmlFor="place" className="sr-only">
          {t.searchLabel}
        </label>
        <SearchIcon className="size-5 shrink-0 text-ink-muted" />
        {/* key: when the place changes (e.g. after "Location"), the field is recreated with the new text. */}
        <input
          key={defaultValue}
          ref={input}
          id="place"
          name="q"
          type="search"
          size={1}
          defaultValue={defaultValue}
          onInput={(event) => setHasText(event.currentTarget.value !== "")}
          placeholder={t.searchLabel}
          autoComplete="address-level2"
          enterKeyHint="search"
          className="min-w-0 flex-1 bg-transparent py-1 text-base font-semibold placeholder:font-normal placeholder:text-ink-muted focus-visible:outline-none"
        />
        {range && (
          <>
            <input type="hidden" name="from" value={range.from} />
            <input type="hidden" name="to" value={range.to} />
          </>
        )}
        {hasText && (
          <button
            type="button"
            onClick={clearText}
            aria-label={t.clearSearch}
            className="animate-fade-in grid size-7 shrink-0 place-items-center rounded-full text-ink-muted transition-colors hover:bg-accent-soft hover:text-accent-ink"
          >
            <CloseIcon className="size-4" />
          </button>
        )}
        <button
          type="button"
          onClick={() => setDatesOpen((open) => !open)}
          aria-label={t.dates.open}
          aria-expanded={datesOpen}
          className={`grid size-9 shrink-0 place-items-center rounded-control transition-colors ${
            range || datesOpen ? "bg-accent-soft text-accent-ink" : "text-ink-muted hover:bg-accent-soft hover:text-accent-ink"
          }`}
        >
          <CalendarIcon className="size-5" />
        </button>
        <button
          type="button"
          onClick={requestLocation}
          disabled={busy}
          aria-label={t.useMyLocation}
          className="flex h-9 shrink-0 items-center gap-1.5 rounded-control bg-accent-soft px-2.5 text-sm font-bold text-accent-ink transition-opacity disabled:opacity-60"
        >
          <CrosshairIcon className={`size-4 ${state === "locating" ? "animate-spin" : ""}`} />
          <span className="hidden sm:inline">{state === "locating" ? t.locating : t.useMyLocation}</span>
        </button>
        <button
          type="submit"
          disabled={busy}
          aria-label={t.searchSubmit}
          className="grid size-9 shrink-0 place-items-center rounded-control bg-accent text-on-accent transition-[opacity,transform] active:scale-95 disabled:opacity-60"
        >
          {navigation.state !== "idle" ? <Spinner /> : <ArrowRightIcon className="size-5" />}
        </button>
      </Form>

      {datesOpen && <DateRangePanel current={range} onApply={applyDates} onClose={() => setDatesOpen(false)} />}
      {range && !datesOpen && <DateRangeChip range={range} onEdit={() => setDatesOpen(true)} onRemove={() => applyDates(null)} />}

      {state === "denied" && (
        <p role="alert" className="animate-fade-in rounded-control bg-warning-soft px-3 py-2 text-sm text-warning-ink">
          {t.locationDenied}
        </p>
      )}
    </div>
  );
}
