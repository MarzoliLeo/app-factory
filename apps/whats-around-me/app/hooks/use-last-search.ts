import { useSyncExternalStore } from "react";

import { onLastSearchChange, readLastSearch } from "../services/search/last-search";

/** "?q=Cesena&from=…" of the last search, or "". On the server (no browser tab yet) always "". */
export function useLastSearch(): string {
  return useSyncExternalStore(onLastSearchChange, readLastSearch, () => "");
}
