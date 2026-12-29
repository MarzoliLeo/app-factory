import { PLACE_WINDOW_HOURS } from "../../../models/plan";
import type { Coordinates, Location } from "../../../models/location";
import { distanceKm } from "../../geo/distance";

export interface SearchedPlace extends Coordinates {
  name: string;
  /** Milliseconds since 1970. */
  searchedAt: number;
}

/** Where the places someone searched are kept: the database with an account, a signed cookie without. */
export interface SearchedPlaceStore {
  since(moment: number): Promise<SearchedPlace[]>;
  add(place: SearchedPlace): Promise<void>;
}

/** `places`: those still open, the last one searched at the end. */
export type PlaceAccess = { open: true } | { open: false; secondsLeft: number; places: Omit<SearchedPlace, "searchedAt">[] };

/** This close, it is still the same place: "Lugano", "Lugano centro" and the phone's position in town. */
const SAME_PLACE_KM = 5;
const WINDOW_MS = PLACE_WINDOW_HOURS * 60 * 60 * 1000;

/**
 * How many different places someone can search. A place searched stays open for the whole window: other dates, other
 * filters, the map and coming back to it are free. When the oldest one closes, there is room for a new one.
 */
export class PlaceAllowance {
  constructor(
    private readonly store: SearchedPlaceStore,
    private readonly limit: number,
    private readonly now: () => number = Date.now,
  ) {}

  async check(location: Location): Promise<PlaceAccess> {
    const places = await this.openPlaces();
    if (places.length < this.limit || places.some((place) => isSame(place, location))) return { open: true };
    const oldest = Math.min(...places.map(({ searchedAt }) => searchedAt));
    return {
      open: false,
      secondsLeft: Math.max(1, Math.ceil((oldest + WINDOW_MS - this.now()) / 1000)),
      places: places.map(({ name, latitude, longitude }) => ({ name, latitude, longitude })),
    };
  }

  /** Counts the place, unless it is one of those already open. */
  async use(location: Location): Promise<void> {
    if ((await this.openPlaces()).some((place) => isSame(place, location))) return;
    const name = location.name.split(",")[0];
    await this.store.add({ name, latitude: location.latitude, longitude: location.longitude, searchedAt: this.now() });
  }

  private openPlaces(): Promise<SearchedPlace[]> {
    return this.store.since(this.now() - WINDOW_MS);
  }
}

function isSame(a: Coordinates, b: Coordinates): boolean {
  return distanceKm(a, b) <= SAME_PLACE_KM;
}
