import type { DayRange } from "../../models/day-range";
import { writeFilter, type FilterChoice } from "../../models/event-filter";

export type SearchPlace = { text: string } | { latitude: number; longitude: number };

export interface Search {
  /** Null before any search: only the choices of the filter are in the address. */
  place: SearchPlace | null;
  range: DayRange | null;
  filter: FilterChoice[];
}

/**
 * The address of a search: /?q=Cesena&from=…&to=…&kind=music,private or /?lat=…&lon=…
 * `page` is "/" for the list, "/map" for the map: both read the same parameters.
 */
export function searchUrl({ place, range, filter }: Search, page: "/" | "/map" = "/"): string {
  const params = new URLSearchParams();
  if (place && "text" in place) {
    params.set("q", place.text);
  } else if (place) {
    params.set("lat", place.latitude.toFixed(5));
    params.set("lon", place.longitude.toFixed(5));
  }
  if (range) {
    params.set("from", range.from);
    params.set("to", range.to);
  }
  if (filter.length > 0) params.set("kind", writeFilter(filter));
  return params.size > 0 ? `${page}?${params}` : page;
}
