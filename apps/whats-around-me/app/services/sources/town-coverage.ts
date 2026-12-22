import { eventDataSource, SOURCE_AREAS, type SourceArea } from "../../models/data-source";
import type { Coordinates } from "../../models/location";
import { distanceKm, KM_PER_DEGREE_OF_LATITUDE } from "../geo/distance";
import type { EventFacts } from "./source-facts-repository";

/** towns.json: every town by area and province, as [name, latitude, longitude]. */
export type TownList = Record<SourceArea, Record<string, [name: string, latitude: number, longitude: number][]>>;

export interface ProvinceCoverage {
  name: string;
  towns: number;
  covered: number;
  /** The towns without any event, in alphabetical order. */
  missing: string[];
}

export interface AreaCoverage {
  towns: number;
  covered: number;
  events: number;
  /** Events on in the next 30 days. */
  soon: number;
  provinces: ProvinceCoverage[];
}

export interface SourceTowns {
  /** Towns where it has events. */
  covered: number;
  /** Of those, the towns where no other source has any. */
  onlyHere: number;
}

/** An event further than this from every town of its area is outside it. */
const NEAR_KM = 12;

type Town = Coordinates & { name: string; province: string; pattern: RegExp };

/**
 * Which towns have events, and thanks to which source. The town is a good guess, not a fact: among those near the
 * event, the first whose name is in the address, otherwise the nearest (docs/source-benchmark.md).
 */
export class TownCoverage {
  private readonly towns: Record<SourceArea, Town[]>;
  /** Area → town → the entries of DATA_SOURCES with events there. */
  private readonly sources: Record<SourceArea, Map<Town, Set<string>>>;
  private readonly events: Record<SourceArea, EventFacts[]> = byArea(() => []);

  /** `events`: those still to come. Double ones count for the towns of their source, not as more events. */
  constructor(list: TownList, events: EventFacts[]) {
    this.towns = byArea((area) => townsOf(list[area]));
    this.sources = byArea(() => new Map());
    for (const event of events) this.place(event);
  }

  of(area: SourceArea, today: string, soonUntil: string): AreaCoverage {
    const covered = this.sources[area];
    const provinces = new Map<string, ProvinceCoverage>();
    for (const town of this.towns[area]) {
      const province = provinces.get(town.province) ?? { name: town.province, towns: 0, covered: 0, missing: [] };
      provinces.set(town.province, province);
      province.towns += 1;
      if (covered.has(town)) province.covered += 1;
      else province.missing.push(town.name);
    }
    for (const { missing } of provinces.values()) missing.sort((a, b) => a.localeCompare(b, "it"));
    const events = this.events[area];
    return {
      towns: this.towns[area].length,
      covered: covered.size,
      events: events.length,
      soon: events.filter(({ firstDay, lastDay }) => firstDay <= soonUntil && lastDay >= today).length,
      provinces: [...provinces.values()].sort((a, b) => b.covered / b.towns - a.covered / a.towns),
    };
  }

  ofSource(area: SourceArea, sourceId: string): SourceTowns {
    const own = [...this.sources[area].values()].filter((sources) => sources.has(sourceId));
    return { covered: own.length, onlyHere: own.filter((sources) => sources.size === 1).length };
  }

  private place(event: EventFacts): void {
    const source = eventDataSource(event.source);
    // What people publish has no source: it belongs to the area it is in.
    const areas = source?.area ? [source.area] : SOURCE_AREAS;
    for (const area of areas) {
      const town = townOf(event, this.towns[area]);
      if (!town) continue;
      const sources = this.sources[area].get(town) ?? new Set();
      this.sources[area].set(town, sources.add(source?.id ?? event.source));
      if (!event.duplicateOf) this.events[area].push(event);
      return;
    }
  }
}

function byArea<T>(make: (area: SourceArea) => T): Record<SourceArea, T> {
  return Object.fromEntries(SOURCE_AREAS.map((area) => [area, make(area)])) as Record<SourceArea, T>;
}

function townsOf(provinces: TownList[SourceArea]): Town[] {
  return Object.entries(provinces).flatMap(([province, towns]) =>
    towns.map(([name, latitude, longitude]) => ({ name, province, latitude, longitude, pattern: wholeWords(name) })),
  );
}

function wholeWords(name: string): RegExp {
  return new RegExp(`(?<!\\p{L})${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?!\\p{L})`, "iu");
}

function townOf(event: EventFacts, towns: Town[]): Town | undefined {
  const near = towns
    // The latitude alone rules out nearly every town, without trigonometry.
    .filter((town) => Math.abs(town.latitude - event.latitude) * KM_PER_DEGREE_OF_LATITUDE <= NEAR_KM)
    .map((town) => ({ town, km: distanceKm(event, town) }))
    .filter(({ km }) => km <= NEAR_KM)
    .sort((a, b) => a.km - b.km);
  const { address } = event;
  return (address && near.find(({ town }) => town.pattern.test(address))?.town) || near[0]?.town;
}
