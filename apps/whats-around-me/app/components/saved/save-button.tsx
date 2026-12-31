import { useState } from "react";
import { Button, buttonVariants } from "@heroui/react";
import { Link, useFetcher, useLocation } from "react-router";

import { useMessages, useSignedIn } from "../../hooks/use-messages";
import { useReportEngagement } from "../../hooks/use-report-engagement";
import type { Event } from "../../models/event";
import type { EventListing } from "../../models/event-listing";
import { HeartIcon } from "../icons";
import { Sparks } from "../ui/sparks";

type Props = {
  event: EventListing;
  /** The day shown on the card: the one saved, for the calendar and the reminder. */
  day: string;
  saved: boolean;
  /** Drawn over a picture: a small white circle in a finger-sized button, so the heart reads on any photo. */
  onPhoto?: boolean;
};

const SPARKS = ["var(--heart)", "var(--gold)", "var(--gold-light)"];

/**
 * The heart that saves an event: red once saved, with a few sparks as it is tapped. Switches at once (the request runs in the background) and stays on the page.
 * Anonymous visitors are taken to sign in and brought back here.
 */
export function SaveButton({ event, day, saved, onPhoto = false }: Props) {
  const t = useMessages();
  const signedIn = useSignedIn();
  const report = useReportEngagement();
  // One request per event, shared by every heart of that event on the page (the card and the open event).
  const fetcher = useFetcher<{ saved?: boolean }>({ key: `save:${event.id}` });
  const location = useLocation();
  // Tapped here: a heart that was already red when the page came does not move.
  const [tapped, setTapped] = useState(false);
  const look = onPhoto ? "size-11 min-w-11 bg-transparent hover:bg-transparent" : "size-12.5 min-w-12.5 rounded-control border border-border";
  const heart = (className: string, sparks = false) => (
    <span className={`relative ${onPhoto ? "grid size-8.5 place-items-center rounded-full bg-white/95 text-[#171412]" : "grid"}`}>
      <HeartIcon className={className} />
      {sparks && <Sparks count={10} colours={SPARKS} reach={17} size={7} />}
    </span>
  );

  if (!signedIn) {
    const back = encodeURIComponent(location.pathname + location.search);
    return (
      <Link
        to={`/sign-in?redirectTo=${back}&reason=save`}
        aria-label={t.save}
        className={buttonVariants({ variant: "ghost", isIconOnly: true, className: look })}
      >
        {heart("size-5")}
      </Link>
    );
  }

  // While the request runs, show what was asked for; then what the server answered. The search is not
  // reloaded after saving (see shouldRevalidate in pages/events.tsx), so the answer is the latest truth.
  const pending = fetcher.formData?.get("intent");
  const isSaved = pending ? pending === "save" : (fetcher.data?.saved ?? saved);

  function onSubmit() {
    setTapped(true);
    if (!isSaved) report(event.id, "saved");
  }

  return (
    <fetcher.Form method="post" action="/saved" onSubmit={onSubmit}>
      <input type="hidden" name="intent" value={isSaved ? "remove" : "save"} />
      <input type="hidden" name="eventId" value={event.id} />
      <input type="hidden" name="event" value={JSON.stringify(eventOnly(event))} />
      <input type="hidden" name="day" value={day} />
      <Button
        type="submit"
        isIconOnly
        variant="ghost"
        aria-pressed={isSaved}
        aria-label={isSaved ? t.savedTab.saved : t.save}
        className={look}
      >
        {heart(isSaved ? `size-5 fill-current text-(--heart) ${tapped ? "save-pop" : ""}` : "size-5", isSaved && tapped)}
      </Button>
    </fetcher.Form>
  );
}

/** The event without what depends on where the user searched from (distance, travel time). */
function eventOnly({ distanceKm: _distance, travel: _travel, nextDay: _nextDay, ongoing: _ongoing, ...event }: EventListing): Event {
  return event;
}
