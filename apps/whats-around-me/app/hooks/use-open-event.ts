import { useLocation, useNavigate, type LinkProps, type ShouldRevalidateFunctionArgs } from "react-router";

import { eventHash, onlyEventChanges } from "../models/event-address";
import type { EventListing, EventOutline } from "../models/event-listing";
import { useWholeEvents } from "./use-event-contents";
import { useHydrated } from "./use-hydrated";

/** What a <Link> needs to open an event over the page, which stays where it is. */
export function useEventLink(id: string): Pick<LinkProps, "to" | "state" | "preventScrollReset"> {
  const { pathname, search } = useLocation();
  return { to: { pathname, search, hash: eventHash(id) }, state: { openedHere: true }, preventScrollReset: true };
}

/** The event open now, among those on the page, and how to close it. */
export function useOpenEvent(events: EventOutline[]): { openEvent: EventListing | null; closeEvent: () => void } {
  const { pathname, search, hash, state } = useLocation();
  const navigate = useNavigate();
  const hydrated = useHydrated();
  const named = hydrated && hash ? events.find((event) => eventHash(event.id) === hash) : undefined;
  const [openEvent = null] = useWholeEvents(named ? [named] : []) ?? [];

  function closeEvent() {
    // Opened from a card: closing is going back. Opened from a pasted address: there is nothing to go back to.
    if ((state as { openedHere?: boolean } | null)?.openedHere) navigate(-1);
    else navigate({ pathname, search }, { replace: true, preventScrollReset: true });
  }
  return { openEvent, closeEvent };
}

/** True when a navigation only opens or closes an event: nothing to load again. For the routes' shouldRevalidate. */
export function onlyOpensEvent({ currentUrl, nextUrl, formMethod }: ShouldRevalidateFunctionArgs): boolean {
  return !formMethod && onlyEventChanges(currentUrl, nextUrl);
}
