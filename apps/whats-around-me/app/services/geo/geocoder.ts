import type { Location } from "../../models/location";

export type GeocodingLanguage = "it" | "en";

/** Turns place names into coordinates and back. One implementation per geocoding service. */
export interface Geocoder {
  /** Best matches for what the user typed, most relevant first. */
  search(text: string, language: GeocodingLanguage): Promise<Location[]>;
  /** The town at these coordinates; name is empty when the service knows nothing. */
  reverse(latitude: number, longitude: number, language: GeocodingLanguage): Promise<Location>;
}
