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
