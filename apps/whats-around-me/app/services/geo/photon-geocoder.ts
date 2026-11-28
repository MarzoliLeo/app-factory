import type { Location } from "../../models/location";
import type { JsonFetcher } from "../http/json-fetcher";
import type { Geocoder } from "./geocoder";

/** Geocoding with Photon (OpenStreetMap data): free, no API key. https://photon.komoot.io */
export class PhotonGeocoder implements Geocoder {
  private static readonly BASE_URL = "https://photon.komoot.io";
  private static readonly MAX_RESULTS = 5;

  constructor(private readonly http: JsonFetcher) {}

  async search(text: string, language: "it" | "en"): Promise<Location[]> {
    const url = new URL("/api/", PhotonGeocoder.BASE_URL);
    url.searchParams.set("q", text);
    url.searchParams.set("limit", String(PhotonGeocoder.MAX_RESULTS));
    // Photon supports only default/de/en/fr. "default" gives local names (Firenze, not Florence): right for Italian.
    if (language === "en") url.searchParams.set("lang", "en");

    const body = await this.http.get<PhotonResponse>(url);
    return body.features.map((feature) => this.toLocation(feature));
  }

  async reverse(latitude: number, longitude: number): Promise<Location> {
    const url = new URL("/reverse", PhotonGeocoder.BASE_URL);
    url.searchParams.set("lat", String(latitude));
    url.searchParams.set("lon", String(longitude));

    const body = await this.http.get<PhotonResponse>(url);
    const name = body.features[0] ? this.toLocation(body.features[0]).name : "";
    return { name, latitude, longitude };
  }

  /** "Cesena, Emilia-Romagna, Italia": the place, then up to two levels of context. */
  private toLocation(feature: PhotonFeature): Location {
    const { name, city, county, state, country } = feature.properties;
    const place = name ?? city ?? "";
    const context = [city !== place ? city : undefined, state ?? county, country].filter(Boolean);
    const [longitude, latitude] = feature.geometry.coordinates;
    return { name: [place, ...context.slice(0, 2)].filter(Boolean).join(", "), latitude, longitude };
  }
}

interface PhotonResponse {
  features: PhotonFeature[];
}

interface PhotonFeature {
  geometry: { coordinates: [longitude: number, latitude: number] };
  properties: { name?: string; city?: string; county?: string; state?: string; country?: string };
}
