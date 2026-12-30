import { useEffect, useRef, useState } from "react";
import { Button, InputGroup, Label, Spinner, TextField } from "@heroui/react";
import { Form, useNavigate, useSearchParams, type NavigateOptions } from "react-router";

import { useDeviceLocation } from "../../hooks/use-device-location";
import { useMessages } from "../../hooks/use-messages";
import { usePageLoading } from "../../hooks/use-page-loading";
import { useSearchGuide } from "../../hooks/use-search-guide";
import type { DayRange } from "../../models/day-range";
import { readFilter, writeFilter, type FilterChoice } from "../../models/event-filter";
import { GUIDE_STEPS, PLACE_LETTERS } from "../../models/search-guide";
import { CloseIcon, NavigateIcon, SearchIcon } from "../icons";
import { DateChoices } from "./date-choices";
import { DateRangePopover } from "./date-range-popover";
import { EventFilterPopover } from "./event-filter-popover";
import { searchUrl, type SearchPlace } from "./search-url";
import { Notice } from "../ui/notice";
import { TypedText } from "../ui/typed-text";

type Props = {
  defaultValue?: string;
  /** Dates picked for the current results, or null for the default window. */
  chosenRange: DayRange | null;
  /** The page that shows the results: the list ("/", default) or the map ("/map"). */
  page?: "/" | "/map";
  /** Laid over the map: a white bar with the calendar inside it, instead of the row of dates below. */
  onMap?: boolean;
  /** Alone on the page, before any search: on a computer it is a little larger. */
  alone?: boolean;
};

const ALONE_BAR = "md:h-15 md:[&_button]:size-13 md:[&_input]:text-lg";
const DATES_BESIDE_BAR = "md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:gap-x-6";

/**
 * The search: where (typed place or device position) and, optionally, when (DateChoices under the bar, or the calendar
 * inside it on the map). The magnifying glass is the submit button, at the end of the bar, where people look for it, with
 * the filter beside it; the position is at the start. On a phone, the keyboard's own "search" key works too.
 * Who never searched is guided to it (models/search-guide.ts).
 * Every search navigates with a view transition, which animates the bar from the centre of the page to the top.
 */
export function LocationSearch({ defaultValue = "", chosenRange, page = "/", onMap = false, alone = false }: Props) {
  const t = useMessages();
  const navigate = useNavigate();
  const next = usePageLoading();
  const loading = next !== null;
  const [searchParams] = useSearchParams();
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(defaultValue);
  const [range, setRange] = useState(chosenRange);
  const guided = useSearchGuide() && alone && text === "";
  // With no events on the page yet, a new place waits for the magnifying glass; over a list it would be too much.
  const pointsToSubmit = alone && !loading && text !== defaultValue && text.trim().length >= PLACE_LETTERS;
  // Read from the address, the coming one while it loads: a quick second choice adds to the first instead of replacing it.
  const filter = readFilter((next ? new URLSearchParams(next.search) : searchParams).get("kind"));

  // After each search the page tells us which dates were really used, and which place (e.g. after "Location").
  useEffect(() => setRange(chosenRange), [chosenRange?.from, chosenRange?.to]);
  useEffect(() => setText(defaultValue), [defaultValue]);

  const search = (place: SearchPlace | null, range: DayRange | null, filter: FilterChoice[], options: NavigateOptions = { viewTransition: true }) =>
    navigate(searchUrl({ place, range, filter }, page), options);
  const { state, requestLocation, forgetRefusal } = useDeviceLocation((latitude, longitude) => search({ latitude, longitude }, range, filter));
  const busy = state === "locating" || loading;
  // The warning about the position does not follow people into the next search.
  useEffect(forgetRefusal, [searchParams]);

  /** The place to search again when only the dates change: the typed text, or the position already in use. */
  function currentPlace(): SearchPlace | null {
    const typed = text.trim();
    if (typed) return { text: typed };
    const latitude = Number(searchParams.get("lat"));
    const longitude = Number(searchParams.get("lon"));
    return searchParams.has("lat") && Number.isFinite(latitude) && Number.isFinite(longitude) ? { latitude, longitude } : null;
  }

  function applyDates(nextRange: DayRange | null) {
    setRange(nextRange);
    const place = currentPlace();
    if (place) search(place, nextRange, filter);
    else input.current?.focus(); // nothing to search yet: the dates wait for a place
  }

  /** The panel stays open over the list, so nothing slides; and going back leaves the search, not one choice at a time. */
  function applyFilter(choices: FilterChoice[]) {
    void search(currentPlace(), range, choices, { replace: true, preventScrollReset: true });
  }

  function clearText() {
    setText("");
    input.current?.focus();
  }

  return (
    <div className={`location-search grid grid-cols-[minmax(0,1fr)] gap-3 ${onMap ? "" : `nudge-buttons ${DATES_BESIDE_BAR}`}`}>
      <Form method="get" role="search" viewTransition>
        <TextField type="search" name="q" value={text} onChange={setText} fullWidth>
          <Label className="sr-only">{t.searchLabel}</Label>
          <InputGroup fullWidth className={`h-13 rounded-control ${onMap ? "bg-overlay shadow-md" : "shadow-none"} ${alone ? ALONE_BAR : ""} ${guided ? "guide-light" : ""}`}>
            {/* HeroUI moves the cursor into the text at any tap in the bar, even in the panels that open from it: on a phone
                the keyboard would open over them. The buttons keep their taps to themselves. */}
            <InputGroup.Prefix className="gap-0 pr-0 pl-1" onClick={(event) => event.stopPropagation()}>
              <Button
                isIconOnly
                variant="ghost"
                onPress={requestLocation}
                isDisabled={busy}
                aria-label={state === "locating" ? t.locating : t.useMyLocation}
                className="size-11 min-w-11 text-accent-soft-foreground"
              >
                {state === "locating" ? <Spinner color="current" size="sm" /> : <NavigateIcon className="size-5" />}
              </Button>
            </InputGroup.Prefix>
            <InputGroup.Input
              ref={input}
              size={1}
              placeholder={t.searchLabel}
              autoComplete="address-level2"
              enterKeyHint="search"
              className={`pl-1 text-[1.0625rem] font-semibold placeholder:font-normal ${guided ? "placeholder:text-transparent" : ""}`}
            />
            {guided && (
              <TypedText
                text={t.searchLabel}
                {...GUIDE_STEPS.question}
                className="typed-question pointer-events-none absolute inset-y-0 left-13 flex items-center whitespace-pre text-[1.0625rem] text-field-placeholder md:left-15 md:text-lg"
              />
            )}
            <InputGroup.Suffix className="gap-0 pr-1 pl-0" onClick={(event) => event.stopPropagation()}>
              {text !== "" && (
                <Button isIconOnly variant="ghost" onPress={clearText} aria-label={t.clearSearch} className="animate-fade-in size-11 min-w-9 w-9 text-muted">
                  <CloseIcon className="size-4" />
                </Button>
              )}
              {onMap && <DateRangePopover current={range} onApply={applyDates} look="in-bar" />}
              <EventFilterPopover current={filter} onApply={applyFilter} />
              <Button
                type="submit"
                isIconOnly
                variant="ghost"
                isPending={loading}
                isDisabled={busy}
                aria-label={t.searchSubmit}
                className="relative size-11 min-w-11 overflow-visible text-accent-soft-foreground"
              >
                {pointsToSubmit && <Sparks />}
                {loading ? <Spinner color="current" size="sm" /> : <SearchIcon className="size-5" />}
              </Button>
            </InputGroup.Suffix>
          </InputGroup>
        </TextField>
        {range && (
          <>
            <input type="hidden" name="from" value={range.from} />
            <input type="hidden" name="to" value={range.to} />
          </>
        )}
        {filter.length > 0 && <input type="hidden" name="kind" value={writeFilter(filter)} />}
      </Form>

      {!onMap && (
        <DateChoices current={range} onApply={applyDates} large={alone} />
      )}

      {state === "denied" && (
        <div className="md:col-span-full">
          <Notice tone="warning" role="alert" onClose={forgetRefusal}>
            {t.locationDenied}
          </Notice>
        </div>
      )}
    </div>
  );
}

/** Golden sparks around the magnifying glass: the next thing to press. */
function Sparks() {
  return (
    <span aria-hidden="true" className="sparks">
      <i />
      <i />
      <i />
      <i />
    </span>
  );
}
