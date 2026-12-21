import type { AddressFinder, AddressMatch } from "./address-finder";

/** Only for the automated tests: a hall in Cesena for any address, nothing for "nowhere". */
export class FixedAddressFinder implements AddressFinder {
  async find(text: string): Promise<AddressMatch[]> {
    if (text === "nowhere") return [];
    return [{ venueName: "Sala di prova", address: "Via Roma 12, Cesena", latitude: 44.1395, longitude: 12.2465, streetOnly: false }];
  }
}
