import type { Location } from "../../models/location";

/** Turns place names into coordinates and back. One implementation per geocoding service. */
export interface Geocoder {
  /** Best matches for what the user typed, most relevant first. */
  search(text: string, language: "it" | "en"): Promise<Location[]>;
  /** The place at these coordinates; name is empty when the service knows nothing. */
  reverse(latitude: number, longitude: number): Promise<Location>;
}
