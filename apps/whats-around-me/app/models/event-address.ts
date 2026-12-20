/** The parts of an address that matter here: both URL and React Router's Location have them. */
type Address = { pathname: string; search: string; hash: string };

/**
 * The open event lives in the address, after "#": /?q=Cesena#event/ert%3A123. So the phone's Back button closes it,
 * and a reload keeps it open. The part after "#" never reaches the server: only the browser opens events.
 */
export function eventHash(id: string): string {
  return `#event/${encodeURIComponent(id)}`;
}

/** True when going from one address to the other only opens or closes an event over the same page. */
export function onlyEventChanges(from: Address, to: Address): boolean {
  return from.pathname === to.pathname && from.search === to.search && from.hash !== to.hash;
}

/** The search parameter that names a shared event, so the server includes it even beyond the visitor's limit. */
export const SHARED_EVENT_PARAM = "event";

/**
 * The address to share an event: the Events page with the same search and dates, the event named in the search (read
 * by the server) and in the hash (opened by the browser). From the map too: the map needs an account, the list does not.
 */
export function sharedEventUrl(current: { origin: string; search: string }, id: string): string {
  const url = new URL("/", current.origin);
  const params = new URLSearchParams(current.search);
  params.set(SHARED_EVENT_PARAM, id);
  url.search = params.toString();
  url.hash = eventHash(id);
  return url.toString();
}
