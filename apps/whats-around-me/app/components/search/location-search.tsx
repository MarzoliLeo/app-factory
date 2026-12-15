import { useEffect, useRef, useState } from "react";
import { Button, InputGroup, Label, Spinner, TextField } from "@heroui/react";
import { Form, useNavigate, useNavigation, useSearchParams } from "react-router";

import { useDeviceLocation } from "../../hooks/use-device-location";
import { useMessages } from "../../hooks/use-messages";
import type { DayRange } from "../../models/day-range";
import { ArrowRightIcon, CloseIcon, CrosshairIcon, SearchIcon } from "../icons";
import { DateRangePopover } from "./date-range-popover";
import { searchUrl, type SearchPlace } from "./search-url";
import { Notice } from "../ui/notice";

type Props = {
  defaultValue?: string;
  /** Dates picked for the current results, or null for the default window. */
  chosenRange: DayRange | null;
  /** The page that shows the results: the list ("/", default) or the map ("/map"). */
  page?: "/" | "/map";
};

/**
 * The search bar: where (typed place or device position) and, optionally, when (calendar icon).
 * Every search navigates with a view transition, which animates the bar from the centre of the page to the top.
 */
export function LocationSearch({ defaultValue = "", chosenRange, page = "/" }: Props) {
  const t = useMessages();
  const navigate = useNavigate();
  const navigation = useNavigation();
  const [searchParams] = useSearchParams();
  const input = useRef<HTMLInputElement>(null);
  const [text, setText] = useState(defaultValue);
  const [range, setRange] = useState(chosenRange);

  // After each search the page tells us which dates were really used, and which place (e.g. after "Location").
  useEffect(() => setRange(chosenRange), [chosenRange?.from, chosenRange?.to]);
  useEffect(() => setText(defaultValue), [defaultValue]);

  const search = (place: SearchPlace, nextRange: DayRange | null) => navigate(searchUrl(place, nextRange, page), { viewTransition: true });
  const { state, requestLocation } = useDeviceLocation((latitude, longitude) => search({ latitude, longitude }, range));
  const busy = state === "locating" || navigation.state !== "idle";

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
    if (place) search(place, nextRange);
    else input.current?.focus(); // nothing to search yet: the dates wait for a place
  }

  function clearText() {
    setText("");
    input.current?.focus();
  }

  return (
    <div className="location-search grid grid-cols-[minmax(0,1fr)] gap-2">
      <Form method="get" role="search" viewTransition>
        <TextField type="search" name="q" value={text} onChange={setText} fullWidth>
          <Label className="sr-only">{t.searchLabel}</Label>
          <InputGroup fullWidth className="h-13 shadow-surface">
            <InputGroup.Prefix className="pl-3.5 text-muted">
              <SearchIcon className="size-5" />
            </InputGroup.Prefix>
            <InputGroup.Input
              ref={input}
              size={1}
              placeholder={t.searchLabel}
              autoComplete="address-level2"
              enterKeyHint="search"
              className="text-base font-semibold placeholder:font-normal"
            />
            {/* HeroUI moves the cursor into the text at any tap in the bar, even in the calendar panel: on a phone the
                keyboard would open over it. These buttons keep their taps to themselves. */}
            <InputGroup.Suffix className="gap-1 pr-1.5" onClick={(event) => event.stopPropagation()}>
              {text !== "" && (
                <Button isIconOnly size="sm" variant="ghost" onPress={clearText} aria-label={t.clearSearch} className="animate-fade-in text-muted">
                  <CloseIcon className="size-4" />
                </Button>
              )}
              <DateRangePopover current={range} onApply={applyDates} />
              <Button size="sm" variant="secondary" onPress={requestLocation} isDisabled={busy} aria-label={t.useMyLocation} className="text-accent-soft-foreground">
                <CrosshairIcon className={`size-4 ${state === "locating" ? "animate-spin" : ""}`} />
                <span className="hidden sm:inline">{state === "locating" ? t.locating : t.useMyLocation}</span>
              </Button>
              <Button type="submit" isIconOnly size="sm" isPending={navigation.state !== "idle"} isDisabled={busy} aria-label={t.searchSubmit}>
                {navigation.state !== "idle" ? <Spinner color="current" size="sm" /> : <ArrowRightIcon className="size-5" />}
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
      </Form>

      {state === "denied" && (
        <Notice tone="warning" role="alert">
          {t.locationDenied}
        </Notice>
      )}
    </div>
  );
}
