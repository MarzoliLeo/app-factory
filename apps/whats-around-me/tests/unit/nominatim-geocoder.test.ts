import { describe, expect, it } from "vitest";

import { NominatimGeocoder } from "../../app/services/geo/nominatim-geocoder";

// The real answers for "Piacenza" on 2026-12-18.
const PROVINCE = { name: "Piacenza", addresstype: "county", lat: "44.8476", lon: "9.66653", address: { county: "Piacenza", state: "Emilia-Romagna" } };
const CITY = { name: "Piacenza", addresstype: "city", lat: "45.0534", lon: "9.69474", address: { city: "Piacenza", state: "Emilia-Romagna" } };
const ELSEWHERE = { ...CITY, name: "Piacenza d'Adige", lat: "45.1" };

const search = (places: unknown[]) => new NominatimGeocoder({ get: async <T>() => places as T }).search("Piacenza", "it");

describe("NominatimGeocoder", () => {
  it("starts from the city, not from the middle of its province", async () => {
    const [first, second] = await search([PROVINCE, CITY]);
    expect(first).toEqual({ name: "Piacenza, Emilia-Romagna", latitude: 45.0534, longitude: 9.69474 });
    expect(second.latitude).toBe(44.8476);
  });

  it("keeps a province when no town has its name", async () => {
    expect((await search([PROVINCE, ELSEWHERE]))[0].latitude).toBe(44.8476);
  });

  it("leaves the order alone when a town comes first", async () => {
    expect((await search([CITY, PROVINCE]))[0].latitude).toBe(45.0534);
    expect(await search([])).toEqual([]);
  });
});
