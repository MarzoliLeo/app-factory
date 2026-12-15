import { useLocation, useNavigate, type LinkProps, type ShouldRevalidateFunctionArgs } from "react-router";

import type { EventListing } from "../models/event-listing";
import { useHydrated } from "./use-hydrated";

/**
 * The open event lives in the address, after "#": /?q=Cesena#event/ert%3A123. So the phone's Back button closes it,
 * and a reload keeps it open. The part after "#" never reaches the server: only the browser opens events.
 */
function eventHash(id: string): string {
  return `#event/${encodeURIComponent(id)}`;
}

/** What a <Link> needs to open an event over the page, which stays where it is. */
export function useEventLink(id: string): Pick<LinkProps, "to" | "state" | "preventScrollReset"> {
  const { pathname, search } = useLocation();
  return { to: { pathname, search, hash: eventHash(id) }, state: { openedHere: true }, preventScrollReset: true };
}

/** The event open now, among those on the page, and how to close it. */
export function useOpenEvent(events: EventListing[]): { openEvent: EventListing | null; closeEvent: () => void } {
  const { pathname, search, hash, state } = useLocation();
  const navigate = useNavigate();
  const hydrated = useHydrated();
  const openEvent = (hydrated && events.find((event) => eventHash(event.id) === hash)) || null;

  function closeEvent() {
    // Opened from a card: closing is going back. Opened from a pasted address: there is nothing to go back to.
    if ((state as { openedHere?: boolean } | null)?.openedHere) navigate(-1);
    else navigate({ pathname, search }, { replace: true, preventScrollReset: true });
  }
  return { openEvent, closeEvent };
}

/** True when a navigation only opens or closes an event: nothing to load again. For the routes' shouldRevalidate. */
export function onlyOpensEvent({ currentUrl, nextUrl, formMethod }: ShouldRevalidateFunctionArgs): boolean {
  const samePage = currentUrl.pathname === nextUrl.pathname && currentUrl.search === nextUrl.search;
  return !formMethod && samePage && currentUrl.hash !== nextUrl.hash;
}
