import { useEffect, useRef, useState } from "react";
import { Button, InputGroup, Label, Spinner, TextField } from "@heroui/react";
import { Form, useNavigate, useNavigation, useSearchParams } from "react-router";

import { useDeviceLocation } from "../../hooks/use-device-location";
import { useMessages } from "../../hooks/use-messages";
import type { DayRange } from "../../models/day-range";
import { CloseIcon, NavigateIcon, SearchIcon } from "../icons";
import { DateChoices } from "./date-choices";
import { DateRangePopover } from "./date-range-popover";
import { searchUrl, type SearchPlace } from "./search-url";
import { Notice } from "../ui/notice";

type Props = {
  defaultValue?: string;
  /** Dates picked for the current results, or null for the default window. */
  chosenRange: DayRange | null;
  /** The page that shows the results: the list ("/", default) or the map ("/map"). */
  page?: "/" | "/map";
  /** Laid over the map: a white bar with the calendar inside it, instead of the row of dates below. */
  onMap?: boolean;
  /** Alone on the page, before any search: on a computer it is larger, with the dates centred below the bar. */
  alone?: boolean;
};

const ALONE_BAR = "md:h-18 md:rounded-card md:px-1.5 md:[&_button]:size-14 md:[&_input]:text-xl md:[&_svg]:size-6";
const DATES_BESIDE_BAR = "md:grid-cols-[minmax(0,1fr)_auto] md:items-center md:gap-x-6";

/**
 * The search: where (typed place or device position) and, optionally, when (DateChoices under the bar, or the calendar
 * inside it on the map). The magnifying glass is the submit button; on a phone, the keyboard's own "search" key too.
 * Every search navigates with a view transition, which animates the bar from the centre of the page to the top.
 */
export function LocationSearch({ defaultValue = "", chosenRange, page = "/", onMap = false, alone = false }: Props) {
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
    <div className={`location-search grid grid-cols-[minmax(0,1fr)] gap-3 ${alone ? "md:gap-5" : onMap ? "" : DATES_BESIDE_BAR}`}>
      <Form method="get" role="search" viewTransition>
        <TextField type="search" name="q" value={text} onChange={setText} fullWidth>
          <Label className="sr-only">{t.searchLabel}</Label>
          <InputGroup fullWidth className={`h-13 rounded-control ${onMap ? "bg-overlay shadow-md" : "shadow-none"} ${alone ? ALONE_BAR : ""}`}>
            <InputGroup.Prefix className="pr-0 pl-1">
              <Button type="submit" isIconOnly variant="ghost" isPending={navigation.state !== "idle"} isDisabled={busy} aria-label={t.searchSubmit} className="size-11 min-w-11 text-muted">
                {navigation.state !== "idle" ? <Spinner color="current" size="sm" /> : <SearchIcon className="size-5" />}
              </Button>
            </InputGroup.Prefix>
            <InputGroup.Input
              ref={input}
              size={1}
              placeholder={t.searchLabel}
              autoComplete="address-level2"
              enterKeyHint="search"
              className="pl-1 text-[1.0625rem] font-semibold placeholder:font-normal"
            />
            {/* HeroUI moves the cursor into the text at any tap in the bar, even in the calendar panel: on a phone the
                keyboard would open over it. These buttons keep their taps to themselves. */}
            <InputGroup.Suffix className="gap-0 pr-1 pl-0" onClick={(event) => event.stopPropagation()}>
              {text !== "" && (
                <Button isIconOnly variant="ghost" onPress={clearText} aria-label={t.clearSearch} className="animate-fade-in size-11 min-w-9 w-9 text-muted">
                  <CloseIcon className="size-4" />
                </Button>
              )}
              {onMap && <DateRangePopover current={range} onApply={applyDates} look="in-bar" />}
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

      {!onMap && <DateChoices current={range} onApply={applyDates} large={alone} />}

      {state === "denied" && (
        <div className="md:col-span-full">
          <Notice tone="warning" role="alert">
            {t.locationDenied}
          </Notice>
        </div>
      )}
    </div>
  );
}
