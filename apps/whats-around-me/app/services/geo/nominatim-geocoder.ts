import type { Location } from "../../models/location";
import type { JsonFetcher } from "../http/json-fetcher";
import type { Geocoder, GeocodingLanguage } from "./geocoder";

/**
 * Geocoding with Nominatim (OpenStreetMap). Free, no key, but strict usage policy:
 * at most 1 request per second, identifiable User-Agent, results must be cached.
 * https://operations.osmfoundation.org/policies/nominatim/
 */
export class NominatimGeocoder implements Geocoder {
  private static readonly BASE_URL = "https://nominatim.openstreetmap.org";
  private static readonly MAX_RESULTS = 5;
  /** Zoom 10 = town level: reverse geocoding names the town, not the street. */
  private static readonly TOWN_ZOOM = 10;

  constructor(private readonly http: JsonFetcher) {}

  async search(text: string, language: GeocodingLanguage): Promise<Location[]> {
    const url = this.url("/search", language);
    url.searchParams.set("q", text);
    url.searchParams.set("limit", String(NominatimGeocoder.MAX_RESULTS));

    const results = await this.http.get<NominatimPlace[]>(url);
    return townsFirst(results).map((place) => ({ name: shortName(place), latitude: Number(place.lat), longitude: Number(place.lon) }));
  }

  async reverse(latitude: number, longitude: number, language: GeocodingLanguage): Promise<Location> {
    const url = this.url("/reverse", language);
    url.searchParams.set("lat", String(latitude));
    url.searchParams.set("lon", String(longitude));
    url.searchParams.set("zoom", String(NominatimGeocoder.TOWN_ZOOM));

    const place = await this.http.get<NominatimPlace | { error: string }>(url);
    return { name: "address" in place ? shortName(place) : "", latitude, longitude };
  }

  private url(path: string, language: GeocodingLanguage): URL {
    const url = new URL(path, NominatimGeocoder.BASE_URL);
    url.searchParams.set("format", "jsonv2");
    url.searchParams.set("addressdetails", "1");
    url.searchParams.set("accept-language", language);
    return url;
  }
}

/** What Nominatim calls an Italian province or a Swiss district. */
const PROVINCE = "county";

/**
 * For "Piacenza" Nominatim answers first with the province, whose middle is in the countryside 23 km from the city.
 * Whoever types a name that both share means the city; a province alone in the answer stays.
 */
function townsFirst(places: NominatimPlace[]): NominatimPlace[] {
  const [first] = places;
  if (first?.addresstype !== PROVINCE) return places;
  const town = places.find((place) => place.addresstype !== PROVINCE && place.name === first.name);
  return town ? [town, ...places.filter((place) => place !== town)] : places;
}

/** "Massagno, Ticino": the town and its region. */
function shortName(place: NominatimPlace): string {
  const a = place.address ?? {};
  const town = a.city ?? a.town ?? a.village ?? a.municipality ?? place.name;
  const region = a.state ?? a.county;
  return [town, region !== town ? region : undefined].filter(Boolean).join(", ");
}

interface NominatimPlace {
  lat: string;
  lon: string;
  name?: string;
  /** "city", "town", "village", "county"… */
  addresstype?: string;
  address?: {
    city?: string;
    town?: string;
    village?: string;
    municipality?: string;
    county?: string;
    state?: string;
  };
}
