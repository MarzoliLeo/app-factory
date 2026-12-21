import type { Coordinates } from "../../models/location";
import type { JsonFetcher } from "../http/json-fetcher";
import type { GeocodingLanguage } from "./geocoder";

/** A venue or street where an event can take place. */
export interface AddressMatch extends Coordinates {
  /** "Palax Arena"; null for a plain street. */
  venueName: string | null;
  /** "Via Pomposa 12, Ferrara". */
  address: string;
  /** The map knows the street but not the number that was typed: the pin is somewhere along the street. */
  streetOnly: boolean;
}

/** Finds the exact place people type: a venue or an address, never just a town (its centre is not the place). */
export interface AddressFinder {
  find(text: string, language: GeocodingLanguage): Promise<AddressMatch[]>;
}

/** Areas, not places: their point is a centre, often kilometres from the event. */
const AREAS = new Set(
  "country state region province county municipality city town village hamlet suburb quarter neighbourhood city_district district borough postcode administrative".split(" "),
);

/**
 * Nominatim (OpenStreetMap), the same service as the search: at most one request per second and no suggestions while
 * typing (its policy forbids them), so people press "Find". The answers are cached by the fetcher.
 */
export class NominatimAddressFinder implements AddressFinder {
  private static readonly URL = "https://nominatim.openstreetmap.org/search";
  private static readonly MAX_RESULTS = 5;

  constructor(private readonly http: JsonFetcher) {}

  async find(text: string, language: GeocodingLanguage): Promise<AddressMatch[]> {
    const url = new URL(NominatimAddressFinder.URL);
    url.search = new URLSearchParams({
      format: "jsonv2",
      addressdetails: "1",
      "accept-language": language,
      limit: String(NominatimAddressFinder.MAX_RESULTS),
      q: text,
    }).toString();
    const places = await this.http.get<NominatimAddress[]>(url);
    const matches = places.flatMap((place) => toMatch(place, typedNumber(text)) ?? []);
    // OpenStreetMap cuts a street into pieces: the same address comes back several times.
    return matches.filter((match, at) => matches.findIndex((other) => label(other) === label(match)) === at);
  }
}

const label = ({ venueName, address }: AddressMatch) => `${venueName}|${address}`;

function toMatch(place: NominatimAddress, typed: string | null): AddressMatch | null {
  if (AREAS.has(place.addresstype ?? "")) return null;
  const a = place.address ?? {};
  const town = a.city ?? a.town ?? a.village ?? a.municipality;
  const venueName = place.name && place.name !== a.road ? place.name : null;
  if (!town || (!a.road && !venueName)) return null;
  const missing = !a.house_number && !venueName && typed !== null && !a.road?.includes(typed) ? typed : null;
  const street = [a.road, a.house_number ?? missing].filter(Boolean).join(" ");
  return {
    venueName,
    address: [street, town].filter(Boolean).join(", "),
    latitude: Number(place.lat),
    longitude: Number(place.lon),
    streetOnly: missing !== null,
  };
}

/** The house number in "Via Roma 12/b, 44121 Ferrara": the last short number, not the postcode. */
function typedNumber(text: string): string | null {
  return text.match(/\b\d{1,4}(?:\/?[a-z])?\b/gi)?.at(-1) ?? null;
}

interface NominatimAddress {
  lat: string;
  lon: string;
  name?: string;
  addresstype?: string;
  address?: { road?: string; house_number?: string; city?: string; town?: string; village?: string; municipality?: string };
}
