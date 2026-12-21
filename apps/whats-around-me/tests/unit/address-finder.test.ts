import { describe, expect, it } from "vitest";

import { NominatimAddressFinder } from "../../app/services/geo/address-finder";

const find = (text: string, answer: object[]) => new NominatimAddressFinder({ get: async <T>() => answer as T }).find(text, "it");
const point = { lat: "44.84", lon: "11.62" };

describe("NominatimAddressFinder", () => {
  it("names a venue and its address", async () => {
    const [match] = await find("palax arena ferrara", [{ ...point, name: "Palax Arena", addresstype: "leisure", address: { road: "Via Pomposa", house_number: "1", city: "Ferrara" } }]);
    expect(match).toEqual({ venueName: "Palax Arena", address: "Via Pomposa 1, Ferrara", latitude: 44.84, longitude: 11.62, streetOnly: false });
  });

  it("keeps the number that was typed and says that the pin is only on the street", async () => {
    const street = { ...point, name: "Via Roma", addresstype: "road", address: { road: "Via Roma", town: "Cento" } };
    expect(await find("Via Roma 12/b, 44042 Cento", [street, street])).toEqual([{ venueName: null, address: "Via Roma 12/b, Cento", latitude: 44.84, longitude: 11.62, streetOnly: true }]);
  });

  it("does not take the number in a street's name for a house number", async () => {
    const [match] = await find("Via 4 Novembre, Cento", [{ ...point, name: "Via 4 Novembre", addresstype: "road", address: { road: "Via 4 Novembre", town: "Cento" } }]);
    expect(match).toMatchObject({ address: "Via 4 Novembre, Cento", streetOnly: false });
  });

  it("refuses a town: its centre is not the place", async () => {
    expect(await find("Ferrara", [{ ...point, name: "Ferrara", addresstype: "city", address: { city: "Ferrara" } }])).toEqual([]);
  });
});
