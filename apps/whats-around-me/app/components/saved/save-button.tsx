import { Button, buttonVariants } from "@heroui/react";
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
  /** Drawn over a picture: a small frosted circle, so the heart reads on any photo. */
  onPhoto?: boolean;
};

/**
 * The heart that saves an event. Switches at once (the request runs in the background) and stays on the page.
 * Anonymous visitors are taken to sign in and brought back here.
 */
export function SaveButton({ event, day, saved, onPhoto = false }: Props) {
  const t = useMessages();
  const signedIn = useSignedIn();
  const fetcher = useFetcher<{ saved?: boolean }>();
  const location = useLocation();
  const look = `${onPhoto ? "size-8 min-w-8 bg-surface/85 shadow-surface backdrop-blur-sm" : ""}`;

  if (!signedIn) {
    const back = encodeURIComponent(location.pathname + location.search);
    return (
      <Link
        to={`/sign-in?redirectTo=${back}&reason=save`}
        aria-label={t.save}
        className={buttonVariants({ variant: "ghost", size: "sm", isIconOnly: true, className: `text-muted ${look}` })}
      >
        <HeartIcon className="size-4" />
      </Link>
    );
  }

  // While the request runs, show what was asked for; then what the server answered. The search is not
  // reloaded after saving (see shouldRevalidate in pages/events.tsx), so the answer is the latest truth.
  const pending = fetcher.formData?.get("intent");
  const isSaved = pending ? pending === "save" : (fetcher.data?.saved ?? saved);

  return (
    <fetcher.Form method="post" action="/saved">
      <input type="hidden" name="intent" value={isSaved ? "remove" : "save"} />
      <input type="hidden" name="eventId" value={event.id} />
      <input type="hidden" name="event" value={JSON.stringify(eventOnly(event))} />
      <input type="hidden" name="day" value={day} />
      <Button
        type="submit"
        isIconOnly
        size="sm"
        variant="ghost"
        aria-pressed={isSaved}
        aria-label={isSaved ? t.savedTab.saved : t.save}
        className={`${isSaved ? "text-accent" : "text-muted"} ${look}`}
      >
        <HeartIcon className={`size-4 ${isSaved ? "save-pop fill-current" : ""}`} />
      </Button>
    </fetcher.Form>
  );
}

/** The event without what depends on where the user searched from (distance, travel time). */
function eventOnly({ distanceKm: _distance, travel: _travel, nextDay: _nextDay, ongoing: _ongoing, ...event }: EventListing): Event {
  return event;
}
