/**
 * The last search on the Events or Map page ("?q=Cesena&from=…", or "" for the empty search bar), so both tabs show
 * the same place and dates when moving between them. Kept for the browser tab, also across reloads.
 */
const STORAGE_KEY = "last-search";

let lastSearch: string | null = null;
const listeners = new Set<() => void>();

export function rememberSearch(search: string): void {
  if (search === readLastSearch()) return;
  lastSearch = search;
  try {
    sessionStorage.setItem(STORAGE_KEY, search);
  } catch {
    // Private browsing can refuse storage: the search is still kept until the page is reloaded.
  }
  listeners.forEach((listener) => listener());
}

export function readLastSearch(): string {
  if (lastSearch === null) {
    try {
      lastSearch = sessionStorage.getItem(STORAGE_KEY) ?? "";
    } catch {
      lastSearch = "";
    }
  }
  return lastSearch;
}

export function onLastSearchChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
