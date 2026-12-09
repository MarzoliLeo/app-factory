import type { DayRange } from "../../models/day-range";

export type SearchPlace = { text: string } | { latitude: number; longitude: number };

/** The home page address for a search: /?q=Cesena&from=…&to=… or /?lat=…&lon=…&from=…&to=… */
export function searchUrl(place: SearchPlace, range: DayRange | null): string {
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
  return `/?${params}`;
}
