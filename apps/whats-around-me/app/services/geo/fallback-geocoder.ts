import type { Location } from "../../models/location";
import type { Geocoder, GeocodingLanguage } from "./geocoder";

export class GeocodingUnavailableError extends Error {
  constructor(readonly causes: unknown[]) {
    super("No geocoding service answered");
    this.name = "GeocodingUnavailableError";
  }
}

/**
 * Tries several geocoders in order and uses the first one that answers (Chain of Responsibility).
 * "Not found" is an answer; only errors and timeouts move on to the next service.
 */
export class FallbackGeocoder implements Geocoder {
  constructor(private readonly geocoders: Geocoder[]) {}

  search(text: string, language: GeocodingLanguage): Promise<Location[]> {
    return this.firstAnswer((geocoder) => geocoder.search(text, language));
  }

  reverse(latitude: number, longitude: number, language: GeocodingLanguage): Promise<Location> {
    return this.firstAnswer((geocoder) => geocoder.reverse(latitude, longitude, language));
  }

  private async firstAnswer<T>(ask: (geocoder: Geocoder) => Promise<T>): Promise<T> {
    const causes: unknown[] = [];
    for (const geocoder of this.geocoders) {
      try {
        return await ask(geocoder);
      } catch (error) {
        console.warn(`Geocoder ${geocoder.constructor.name} failed, trying the next one`, error);
        causes.push(error);
      }
    }
    throw new GeocodingUnavailableError(causes);
  }
}
