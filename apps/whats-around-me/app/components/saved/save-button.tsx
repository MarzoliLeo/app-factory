import { Link, useFetcher, useLocation } from "react-router";

import { useMessages, useSignedIn } from "../../hooks/use-messages";
import type { Event } from "../../models/event";
import type { EventListing } from "../../models/event-listing";
import { HeartIcon } from "../icons";

type Props = {
  event: EventListing;
  /** The day shown on the card: the one saved, for the calendar and the reminder. */
  day: string;
  saved: boolean;
};

/**
 * Save / Saved on a card. Switches at once (the request runs in the background) and stays on the page.
 * Anonymous visitors are taken to sign in and brought back here.
 */
export function SaveButton({ event, day, saved }: Props) {
  const t = useMessages();
  const signedIn = useSignedIn();
  const fetcher = useFetcher<{ saved?: boolean }>();
  const location = useLocation();
  const className =
    "flex flex-1 items-center justify-center gap-1.5 rounded-control border py-2.5 text-sm font-bold transition-[transform,background-color,border-color] active:scale-[0.98]";

  if (!signedIn) {
    const back = encodeURIComponent(location.pathname + location.search);
    return (
      <Link to={`/sign-in?redirectTo=${back}&reason=save`} className={`${className} border-line-strong`}>
        <HeartIcon className="size-4" />
        {t.save}
      </Link>
    );
  }

  // While the request runs, show what was asked for; then what the server answered. The search is not
  // reloaded after saving (see shouldRevalidate in pages/events.tsx), so the answer is the latest truth.
  const pending = fetcher.formData?.get("intent");
  const isSaved = pending ? pending === "save" : (fetcher.data?.saved ?? saved);

  return (
    <fetcher.Form method="post" action="/saved" className="flex flex-1">
      <input type="hidden" name="intent" value={isSaved ? "remove" : "save"} />
      <input type="hidden" name="eventId" value={event.id} />
      <input type="hidden" name="event" value={JSON.stringify(eventOnly(event))} />
      <input type="hidden" name="day" value={day} />
      <button
        type="submit"
        aria-pressed={isSaved}
        className={`${className} ${isSaved ? "border-accent bg-accent-soft text-accent-ink" : "border-line-strong"}`}
      >
        <HeartIcon className={`size-4 ${isSaved ? "save-pop fill-current" : ""}`} />
        {isSaved ? t.savedTab.saved : t.save}
      </button>
    </fetcher.Form>
  );
}

/** The event without what depends on where the user searched from (distance, travel time). */
function eventOnly({ distanceKm: _distance, travel: _travel, nextDay: _nextDay, ongoing: _ongoing, ...event }: EventListing): Event {
  return event;
}
