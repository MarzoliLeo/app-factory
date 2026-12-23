import { describe, expect, it } from "vitest";

import { eventDataSource, providerTown } from "../../app/models/data-source";
import { findDuplicateMarks, type DuplicateCandidate } from "../../app/services/import/duplicate-finder";
import { isSameEvent, titleWords } from "../../app/services/import/same-event";

const PIACENZA = { latitude: 45.0525, longitude: 9.6934 };

function candidate(source: string, title: string, firstDay: string, lastDay = firstDay, more: Partial<DuplicateCandidate> = {}): DuplicateCandidate {
  return { id: `${source}:${title}`, source, title, firstDay, lastDay, days: [], ...PIACENZA, descriptionLength: 0, facts: 0, duplicateOf: null, ...more };
}

describe("titleWords", () => {
  it("drops accents, articles, years and edition numbers", () => {
    expect([...titleWords("37ª Rassegna di Presepi della Città 2026 - XII edizione")]).toEqual(["rassegna", "presepi", "citta"]);
  });
});

/** Real pairs found on 2026-12-18 between the regional portal and the municipalities. */
describe("isSameEvent", () => {
  const christmas = candidate("region", "Natale a Piacenza", "2026-11-21", "2027-01-06");

  it.each([
    ["same title and dates", candidate("region", "Armi e bagagli", "2027-03-20", "2027-03-21"), candidate("town", "Armi e Bagagli", "2027-03-20", "2027-03-21")],
    ["a longer title, same dates", christmas, candidate("town", "Natale a Piacenza: città in festa", "2026-11-21", "2027-01-06")],
    ["same title, one day of a longer run", candidate("region", "Mercatino dell'antiquariato", "2026-12-01", "2027-02-28"), candidate("town", "Mercatino dell’Antiquariato", "2026-12-20")],
  ])("yes: %s", (_name, a, b) => {
    expect(isSameEvent(a, b)).toBe(true);
    expect(isSameEvent(b, a)).toBe(true);
  });

  it.each([
    ["similar title, other dates", christmas, candidate("town", "Il Natale nei Teatri di Piacenza", "2026-11-24", "2027-01-17")],
    ["only one word in common", christmas, candidate("town", "Tombola di Natale", "2026-12-22")],
    ["same title and dates in another town", candidate("region", "Capodanno in piazza", "2026-12-31"), candidate("town", "Capodanno in piazza", "2026-12-31", "2026-12-31", { latitude: 44.8 })],
    ["same title on other evenings", candidate("region", "Concerto di Natale", "2026-12-20"), candidate("town", "Concerto di Natale", "2026-12-26")],
    ["two events of the same source", candidate("town", "Visita guidata", "2026-12-20"), candidate("town", "Visita guidata", "2026-12-20")],
    ["titles with no word to compare", candidate("region", "2026", "2026-12-20"), candidate("town", "2026", "2026-12-20")],
  ])("no: %s", (_name, a, b) => {
    expect(isSameEvent(a, b)).toBe(false);
    expect(isSameEvent(b, a)).toBe(false);
  });
});

describe("findDuplicateMarks", () => {
  const town = candidate("town", "Armi e Bagagli", "2027-03-20");
  const region = candidate("region", "Armi e bagagli", "2027-03-20", "2027-03-20", { facts: 1 });

  it("hides the poorer one, whatever the order", () => {
    const expected = [{ id: town.id, duplicateOf: region.id }];
    expect(findDuplicateMarks([town, region])).toEqual(expected);
    expect(findDuplicateMarks([region, town])).toEqual(expected);
  });

  it.each([
    ["a real description beats one more fact", { descriptionLength: 400 }, { facts: 1 }],
    ["more facts beat a single line", { facts: 3 }, { descriptionLength: 40, facts: 1 }],
    ["with the same facts, the longer description wins", { descriptionLength: 900, facts: 2 }, { descriptionLength: 300, facts: 2 }],
  ])("%s", (_name, richer, poorer) => {
    const [a, b] = [{ ...town, ...richer }, { ...region, ...{ facts: 0 }, ...poorer }];
    expect(findDuplicateMarks([b, a])).toEqual([{ id: b.id, duplicateOf: a.id }]);
  });

  it("returns nothing when the marks are already right", () => {
    expect(findDuplicateMarks([region, { ...town, duplicateOf: region.id }])).toEqual([]);
  });

  it("shows an event again when it no longer matches", () => {
    const changed = { ...town, title: "Un altro evento", duplicateOf: region.id };
    expect(findDuplicateMarks([region, changed])).toEqual([{ id: town.id, duplicateOf: null }]);
  });

  it("leaves alone an event hidden behind one outside the area", () => {
    expect(findDuplicateMarks([{ ...town, duplicateOf: "region:elsewhere" }])).toEqual([]);
  });

  it("finds a pair across two squares of the grid", () => {
    const west = { ...town, longitude: 9.6999 };
    const east = { ...region, longitude: 9.7001 };
    expect(findDuplicateMarks([west, east])).toHaveLength(1);
  });
});

describe("providerTown", () => {
  it.each([
    ["municipium-san-mauro-pascoli", "San Mauro Pascoli"],
    ["municipium-lombardy-monza", "Monza"],
    ["town-friuli-venezia-giulia-sacile", "Sacile"],
    ["opencity-trentino-rovereto", "Rovereto"],
  ])("%s is %s", (provider, town) => expect(providerTown(provider)).toBe(town));
});

describe("eventDataSource", () => {
  it("finds the licence of a municipality under its platform", () => {
    expect(eventDataSource("municipium-forli")?.licence).toBe("CC BY 4.0");
    expect(eventDataSource("municipium-forli")?.area).toBe("emilia-romagna");
    expect(eventDataSource("municipium-lombardy-monza")?.area).toBe("lombardy");
    expect(eventDataSource("opencity-trentino-rovereto")?.id).toBe("towns-trentino-south-tyrol");
    expect(eventDataSource("town-piedmont-torino")?.id).toBe("towns-piedmont");
    expect(eventDataSource("town-emilia-romagna-cesena")?.id).toBe("towns-emilia-romagna");
    expect(eventDataSource("town-aosta-valley-gressan")?.area).toBe("aosta-valley");
    expect(eventDataSource("eventfrog-switzerland")?.area).toBe("switzerland");
    expect(eventDataSource("eventfrog")?.area).toBe("ticino");
    expect(eventDataSource("emilia-romagna-tourism")?.name).toBe("Emilia-Romagna Turismo");
    expect(eventDataSource("unknown")).toBeUndefined();
  });
});
