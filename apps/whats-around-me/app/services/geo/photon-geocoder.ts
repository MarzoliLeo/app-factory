import type { Location } from "../../models/location";
import type { JsonFetcher } from "../http/json-fetcher";
import type { Geocoder, GeocodingLanguage } from "./geocoder";

/** Geocoding with Photon (OpenStreetMap data): free, no API key. https://photon.komoot.io */
export class PhotonGeocoder implements Geocoder {
  private static readonly BASE_URL = "https://photon.komoot.io";
  private static readonly MAX_RESULTS = 5;

  constructor(private readonly http: JsonFetcher) {}

  async search(text: string, language: GeocodingLanguage): Promise<Location[]> {
    const url = this.url("/api/", language);
    url.searchParams.set("q", text);
    url.searchParams.set("limit", String(PhotonGeocoder.MAX_RESULTS));

    const body = await this.http.get<PhotonResponse>(url);
    return body.features.map((feature) => ({ ...coordinatesOf(feature), name: shortName(feature, feature.properties.name) }));
  }

  async reverse(latitude: number, longitude: number, language: GeocodingLanguage): Promise<Location> {
    const url = this.url("/reverse", language);
    url.searchParams.set("lat", String(latitude));
    url.searchParams.set("lon", String(longitude));

    const body = await this.http.get<PhotonResponse>(url);
    const feature = body.features[0];
    // The nearest feature is often a street or a building: name the town it is in.
    const name = feature ? shortName(feature, feature.properties.city ?? feature.properties.name) : "";
    return { name, latitude, longitude };
  }

  private url(path: string, language: GeocodingLanguage): URL {
    const url = new URL(path, PhotonGeocoder.BASE_URL);
    // Photon supports only default/de/en/fr. "default" gives local names (Firenze, not Florence): right for Italian.
    if (language === "en") url.searchParams.set("lang", "en");
    return url;
  }
}

/** "Massagno, Ticino": the place and its region. Countries are left out (Photon lists them in several languages). */
function shortName(feature: PhotonFeature, place: string | undefined): string {
  const region = feature.properties.state ?? feature.properties.county;
  return [place, region !== place ? region : undefined].filter(Boolean).join(", ");
}

function coordinatesOf(feature: PhotonFeature) {
  const [longitude, latitude] = feature.geometry.coordinates;
  return { latitude, longitude };
}

interface PhotonResponse {
  features: PhotonFeature[];
}

interface PhotonFeature {
  geometry: { coordinates: [longitude: number, latitude: number] };
  properties: { name?: string; city?: string; county?: string; state?: string };
}
