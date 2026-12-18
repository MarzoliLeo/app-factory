import { useSyncExternalStore } from "react";
import { useLocation } from "react-router";

import { onLastSearchChange, readLastSearch } from "../services/search/last-search";

/** The pages that have a search in their address. */
const SEARCH_PAGES = ["/", "/map"];

/**
 * The last search made in this browser tab ("?q=Cesena", or ""). On the pages that have one it is read from the
 * address, which the server knows too: the links are right in the first HTML, even when tapped before React starts.
 */
export function useLastSearch(): string {
  const { pathname, search } = useLocation();
  const remembered = useSyncExternalStore(onLastSearchChange, readLastSearch, () => "");
  return SEARCH_PAGES.includes(pathname) ? search : remembered;
}
