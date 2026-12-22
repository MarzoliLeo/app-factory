import { defaultRange, normaliseRange, type DayRange } from "../models/day-range";
import { readFilter, type FilterChoice } from "../models/event-filter";
import type { GeocodingLanguage } from "./geo/geocoder";
import type { PlaceRequest } from "./find-events-use-case";

export interface SearchRequest {
  /** Null when nothing was asked yet (the empty home page). */
  place: PlaceRequest | null;
  /** The text typed in the bar, empty for a search by device position. */
  query: string;
  range: DayRange;
  /** True when the visitor picked dates; false means the default window. */
  datesChosen: boolean;
  /** What the visitor narrowed the search to; empty = everything. */
  filter: FilterChoice[];
}

/**
 * Reads the home page URL:
 *   /?q=Cesena                          typed place
 *   /?lat=44.14&lon=12.24               device position
 *   …&from=2026-12-12&to=2026-12-14     optional dates (both ends included)
 *   …&kind=music,private                optional filter (models/event-filter.ts)
 * `today` is the visitor's own (see visitorTimeZone): past days and the default window start from it.
 */
export function readSearchRequest(url: URL, language: GeocodingLanguage, today: string): SearchRequest {
  const params = url.searchParams;
  const datesChosen = params.has("from") || params.has("to");
  const range = datesChosen ? normaliseRange(params.get("from"), params.get("to"), today) : defaultRange(today);
  const query = params.get("q")?.trim() ?? "";
  return { place: readPlace(params, query, language), query, range, datesChosen, filter: readFilter(params.get("kind")) };
}

function readPlace(params: URLSearchParams, query: string, language: GeocodingLanguage): PlaceRequest | null {
  const latitude = Number(params.get("lat"));
  const longitude = Number(params.get("lon"));
  if (params.has("lat") && params.has("lon") && Number.isFinite(latitude) && Number.isFinite(longitude)) {
    return { kind: "coordinates", latitude, longitude, language };
  }
  return query ? { kind: "text", text: query, language } : null;
}
