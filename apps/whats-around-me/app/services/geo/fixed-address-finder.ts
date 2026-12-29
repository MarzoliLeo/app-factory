import type { AddressFinder, AddressMatch } from "./address-finder";

const HALL: AddressMatch = { venueName: "Sala di prova", address: "Via Roma 12, Cesena", latitude: 44.1395, longitude: 12.2465, streetOnly: false };
const THEATRE: AddressMatch = { venueName: "Teatro di prova", address: "Piazza Guidazzi 8, Cesena", latitude: 44.1378, longitude: 12.2431, streetOnly: false };

/** Only for the automated tests: a hall in Cesena for any address, two places for "two places", nothing for "nowhere". */
export class FixedAddressFinder implements AddressFinder {
  async find(text: string): Promise<AddressMatch[]> {
    if (text === "nowhere") return [];
    return text === "two places" ? [HALL, THEATRE] : [HALL];
  }
}
