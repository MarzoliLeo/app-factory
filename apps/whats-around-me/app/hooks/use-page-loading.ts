import { useLocation, useNavigation, type Location } from "react-router";

import { onlyEventChanges } from "../models/event-address";

/**
 * Where the visitor is going while the next page loads, or null. Closing an event is a navigation too, but nothing
 * loads: the page under it must stay exactly as it is, without spinners or placeholders.
 */
export function usePageLoading(): Location | null {
  const current = useLocation();
  const next = useNavigation().location;
  return next && !onlyEventChanges(current, next) ? next : null;
}
