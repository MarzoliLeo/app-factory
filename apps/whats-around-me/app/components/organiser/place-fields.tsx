import { useEffect, useState } from "react";
import { Spinner } from "@heroui/react";
import { useFetcher } from "react-router";

import { useMessages } from "../../hooks/use-messages";
import type { SubmissionDetails } from "../../models/event-submission";
import type { loader } from "../../pages/find-address";
import type { AddressMatch } from "../../services/geo/address-finder";
import { TextField } from "../forms/text-field";
import { CheckIcon, ExternalIcon, PinIcon } from "../icons";

type Props = { sent: SubmissionDetails | null; error: string | null };
type Point = Pick<AddressMatch, "latitude" | "longitude" | "streetOnly">;

/**
 * Where the event is. People type a venue or an address; the search starts by itself when they leave the field or press
 * Enter, and a single answer is taken at once (otherwise they choose). Its position is what puts the event on the map,
 * so changing the text afterwards searches again. Not while typing: Nominatim's policy forbids suggestions as you type.
 */
export function PlaceFields({ sent, error }: Props) {
  const t = useMessages().organiser;
  const finder = useFetcher<typeof loader>();
  const [address, setAddress] = useState(sent?.address ?? "");
  const [venueName, setVenueName] = useState(sent?.venueName ?? "");
  const [point, setPoint] = useState<Point | null>(sent && { ...sent, streetOnly: false });
  /** The answer on screen is about this text; typing something else hides it. */
  const [asked, setAsked] = useState<string | null>(null);

  const finding = finder.state !== "idle";
  const answer = !finding && !point && asked === address ? finder.data : undefined;

  function find() {
    const text = address.trim();
    if (text === "" || point || asked === address) return;
    setAsked(address);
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
  }

  return (
    <div className="grid gap-3">
      <TextField
        name="address"
        label={t.address}
        hint={point ? undefined : t.addressHint}
        placeholder={t.addressPlaceholder}
        required
        maxLength={300}
        value={address}
        onChange={(text) => {
          setAddress(text);
          setPoint(null);
        }}
        onBlur={find}
        onKeyDown={(event) => {
          // Enter looks for the place instead of sending the whole form.
          if (event.key !== "Enter") return;
          event.preventDefault();
          find();
        }}
        error={point || answer || finding ? null : error}
        icon={<PinIcon className="size-4" />}
        suffix={finding && <Spinner size="sm" aria-label={t.searching} className="me-2" />}
      />
      {point && (
        <>
          <input type="hidden" name="latitude" value={point.latitude} />
          <input type="hidden" name="longitude" value={point.longitude} />
          <p role="status" className="animate-fade-in flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
            <span className="flex items-center gap-1.5 font-semibold">
              <CheckIcon className="size-4 text-accent-soft-foreground" />
              {t.placeFound}
            </span>
            <a
              href={`https://www.google.com/maps/search/?api=1&query=${point.latitude},${point.longitude}`}
              target="_blank"
              rel="noopener noreferrer"
              className="flex items-center gap-1 underline underline-offset-3"
            >
              {t.checkMap}
              <ExternalIcon className="size-3.5" />
            </a>
            {point.streetOnly && <span className="basis-full text-muted">{t.streetOnly}</span>}
          </p>
        </>
      )}

      {answer?.status === "found" && answer.places.length > 1 && (
        <div className="animate-fade-in grid gap-1.5" role="group" aria-label={t.choosePlace}>
          <p className="text-sm font-medium">{t.choosePlace}</p>
          <ul className="overflow-hidden rounded-card border border-border">
            {answer.places.map((match) => (
              <li key={`${match.latitude},${match.longitude}`} className="border-b border-separator last:border-0">
                <button type="button" onClick={() => choose(match)} className="flex min-h-12 w-full cursor-pointer items-center gap-3 px-3.5 py-2.5 text-left transition-colors hover:bg-default">
                  <PinIcon className="size-4 shrink-0 text-accent-soft-foreground" />
                  <span className="grid min-w-0">
                    <span className="font-semibold">{match.venueName ?? match.address}</span>
                    {match.venueName && <span className="text-sm text-muted">{match.address}</span>}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
      {answer && (answer.status === "unavailable" || answer.places.length === 0) && (
        <p role="alert" className="animate-fade-in text-sm text-danger">
          {answer.status === "unavailable" ? t.placeServiceDown : t.placeNotFound}
        </p>
      )}

      <TextField name="venueName" label={t.venueName} hint={t.venueNameHint} value={venueName} onChange={setVenueName} maxLength={150} />
    </div>
  );
}
