import type { DayRange } from "../../models/day-range";

export type SearchPlace = { text: string } | { latitude: number; longitude: number };

/**
 * The address of a search: /?q=Cesena&from=…&to=… or /?lat=…&lon=…&from=…&to=…
 * `page` is "/" for the list, "/map" for the map: both read the same parameters.
 */
export function searchUrl(place: SearchPlace, range: DayRange | null, page: "/" | "/map" = "/"): string {
  const params = new URLSearchParams();
  if ("text" in place) {
    params.set("q", place.text);
  } else {
    params.set("lat", place.latitude.toFixed(5));
    params.set("lon", place.longitude.toFixed(5));
  }
  if (range) {
    params.set("from", range.from);
    params.set("to", range.to);
  }
  return `${page}?${params}`;
}
