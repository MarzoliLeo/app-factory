import { useEffect, useRef, useState } from "react";
import { Spinner } from "@heroui/react";
import { useFetcher } from "react-router";

import { useMessages } from "../../hooks/use-messages";
import type { SubmissionDetails } from "../../models/event-submission";
import type { loader } from "../../pages/find-address";
import type { AddressMatch } from "../../services/geo/address-finder";
import { TextField } from "../forms/text-field";
import { CheckIcon, ExternalIcon, PinIcon } from "../icons";
import { PlaceMap } from "./place-map";
import { PLACE_LIST_ID, PlaceList, placeOptionId } from "./place-list";

type Props = {
  sent: Partial<SubmissionDetails> | null;
  /** On screen now: the map is drawn, and downloaded, only then. */
  shown: boolean;
  /** The event's first day, for the sign on the map. */
  day: string | undefined;
  error: string | null;
  onChange: () => void;
};
type Point = Pick<AddressMatch, "latitude" | "longitude" | "streetOnly">;

/**
 * Where the event is. People type a venue or an address; the search starts by itself when they leave the field or press
 * Enter, and a single answer is taken at once (otherwise they choose from the list that opens from the field). Its position is what puts the event on the map,
 * so changing the text afterwards searches again. Not while typing: Nominatim's policy forbids suggestions as you type.
 */
export function PlaceFields({ sent, shown, day, error, onChange }: Props) {
  const t = useMessages().organiser;
  const finder = useFetcher<typeof loader>();
  const [address, setAddress] = useState(sent?.address ?? "");
  const [venueName, setVenueName] = useState(sent?.venueName ?? "");
  const [point, setPoint] = useState<Point | null>(() => {
    const { latitude, longitude } = sent ?? {};
    return latitude === undefined || longitude === undefined ? null : { latitude, longitude, streetOnly: false };
  });
  /** The answer on screen is about this text; typing something else hides it. */
  const [asked, setAsked] = useState<string | null>(null);
  /** The list was closed without choosing: going back to the field opens it again. */
  const [closed, setClosed] = useState(false);
  const [active, setActive] = useState(0);
  const field = useRef<HTMLDivElement>(null);

  const finding = finder.state !== "idle";
  const answer = !finding && !point && asked === address ? finder.data : undefined;

  const places = answer?.status === "found" && answer.places.length > 1 ? answer.places : [];
  const open = places.length > 0 && !closed;

  // A tap anywhere else closes the list.
  useEffect(() => {
    if (!open) return;
    const onDown = (event: PointerEvent) => !field.current?.contains(event.target as Node) && setClosed(true);
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  function find() {
    const text = address.trim();
    if (places.length > 0) return;
    if (text === "" || point || asked === address) return;
    setAsked(address);
    setClosed(false);
    setActive(0);
    finder.load(`/find-address?q=${encodeURIComponent(text)}`);
  }

  // One place found: nothing to choose.
  const only = answer?.status === "found" && answer.places.length === 1 ? answer.places[0] : null;
  useEffect(() => {
    if (only) choose(only);
  }, [only]);

  function choose(match: AddressMatch) {
    setPoint(match);
    setAddress(match.address);
    if (match.venueName) setVenueName(match.venueName);
    onChange();
  }

  function onKey(event: React.KeyboardEvent<HTMLInputElement>) {
    if (open && event.key === "Escape") {
      event.preventDefault();
      setClosed(true);
    } else if (places.length > 0 && (event.key === "ArrowDown" || event.key === "ArrowUp")) {
      event.preventDefault();
      if (open) setActive((active + (event.key === "ArrowDown" ? 1 : places.length - 1)) % places.length);
      else setClosed(false);
    } else if (event.key === "Enter") {
      // Enter looks for the place, then takes the one pointed at, instead of sending the whole form.
      event.preventDefault();
      if (open) choose(places[active]);
      else if (places.length > 0) setClosed(false);
      else find();
    }
  }

  return (
    <div className="grid max-w-xl gap-4">
      <div ref={field}>
        <TextField
          name="address"
          label={t.address}
          hint={places.length > 0 ? t.choosePlace : undefined}
          placeholder={t.addressPlaceholder}
          required
          maxLength={300}
          value={address}
          onChange={(text) => {
            setAddress(text);
            setPoint(null);
          }}
          onBlur={find}
          onFocus={() => setClosed(false)}
          onKeyDown={onKey}
          list={{
            open,
            panel: <PlaceList places={places} active={active} onPoint={setActive} onChoose={choose} />,
            input: { role: "combobox", "aria-expanded": open, "aria-controls": open ? PLACE_LIST_ID : undefined, "aria-activedescendant": open ? placeOptionId(active) : undefined },
          }}
          error={point || answer || finding ? null : error}
          icon={<PinIcon className="size-4" />}
          suffix={finding && <Spinner size="sm" aria-label={t.searching} className="me-2" />}
        />
      </div>
      {point && (
        <>
          <input type="hidden" name="latitude" value={point.latitude} />
          <input type="hidden" name="longitude" value={point.longitude} />
          <div className="animate-fade-in overflow-hidden rounded-card border border-border">
            {shown && <PlaceMap at={point} day={day} label={t.steps.mapOf(address)} />}
            <div className="flex items-center gap-2 px-3.5 text-sm">
              {point.streetOnly ? <PinIcon className="size-4 shrink-0 text-accent-soft-foreground" /> : <CheckIcon className="size-4 shrink-0 text-accent-soft-foreground" />}
              <p role="status" className="flex-1 py-2.5 leading-snug font-semibold">
                {point.streetOnly ? t.streetOnly : t.placeFound}
              </p>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${point.latitude},${point.longitude}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex min-h-11 shrink-0 items-center gap-1 underline underline-offset-3"
              >
                {t.openMap}
                <ExternalIcon className="size-3.5" />
              </a>
            </div>
          </div>
        </>
      )}

      {answer && (answer.status === "unavailable" || answer.places.length === 0) && (
        <p role="alert" className="animate-fade-in text-sm text-danger">
          {answer.status === "unavailable" ? t.placeServiceDown : t.placeNotFound}
        </p>
      )}

      <TextField name="venueName" label={t.venueName} placeholder={t.venueNamePlaceholder} value={venueName} onChange={setVenueName} maxLength={150} />
    </div>
  );
}
