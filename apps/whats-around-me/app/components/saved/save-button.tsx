import { Button, buttonVariants } from "@heroui/react";
import { Link, useFetcher, useLocation } from "react-router";

import { useMessages, useSignedIn } from "../../hooks/use-messages";
import { useReportEngagement } from "../../hooks/use-report-engagement";
import type { Event } from "../../models/event";
import type { EventListing } from "../../models/event-listing";
import { HeartIcon } from "../icons";

type Props = {
  event: EventListing;
  /** The day shown on the card: the one saved, for the calendar and the reminder. */
  day: string;
  saved: boolean;
  /** Drawn over a picture: a small white circle in a finger-sized button, so the heart reads on any photo. */
  onPhoto?: boolean;
};

/**
 * The heart that saves an event. Switches at once (the request runs in the background) and stays on the page.
 * Anonymous visitors are taken to sign in and brought back here.
 */
export function SaveButton({ event, day, saved, onPhoto = false }: Props) {
  const t = useMessages();
  const signedIn = useSignedIn();
  const report = useReportEngagement();
  // One request per event, shared by every heart of that event on the page (the card and the open event).
  const fetcher = useFetcher<{ saved?: boolean }>({ key: `save:${event.id}` });
  const location = useLocation();
  const look = onPhoto ? "size-11 min-w-11 bg-transparent hover:bg-transparent" : "size-12.5 min-w-12.5 rounded-control border border-border";
  const heart = (className: string) => (
    <span className={onPhoto ? "grid size-8.5 place-items-center rounded-full bg-white/95 text-[#171412]" : "contents"}>
      <HeartIcon className={className} />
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

  return (
    <fetcher.Form method="post" action="/saved" onSubmit={() => void (isSaved || report(event.id, "saved"))}>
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
        {heart(isSaved ? `save-pop size-5 fill-current ${onPhoto ? "text-sign" : "text-accent"}` : "size-5")}
      </Button>
    </fetcher.Form>
  );
}

/** The event without what depends on where the user searched from (distance, travel time). */
function eventOnly({ distanceKm: _distance, travel: _travel, nextDay: _nextDay, ongoing: _ongoing, ...event }: EventListing): Event {
  return event;
}
