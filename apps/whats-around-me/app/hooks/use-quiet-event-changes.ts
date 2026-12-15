import { useLayoutEffect, useRef } from "react";
import { useLocation } from "react-router";

import { onlyEventChanges } from "../models/event-address";

/**
 * After a search has moved the bar with a view transition, React Router plays one at every "back" on the same page,
 * even when it only closes an event: the whole page would fade for nothing. React Router has no setting for it, so
 * this marks <html> in those moments, and styles/animations.css skips the transition.
 */
export function useQuietEventChanges(): void {
  const location = useLocation();
  const previous = useRef(location);
  useLayoutEffect(() => {
    document.documentElement.toggleAttribute("data-only-event-changes", onlyEventChanges(previous.current, location));
    previous.current = location;
  }, [location]);
}
