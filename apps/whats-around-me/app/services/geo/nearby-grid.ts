import type { Coordinates } from "../../models/location";

/**
 * Finds what is near a point without looking at everything: the map is cut into squares, and only the point's own
 * square and the eight around it are looked at. The side must be at least the distance that counts as near. What comes
 * back may be a little further than that: whoever asks measures the exact distance.
 */
export class NearbyGrid<T> {
  private readonly cells = new Map<string, T[]>();

  constructor(private readonly cellDegrees: number) {}

  add(place: Coordinates, item: T): void {
    const key = `${this.cellOf(place.latitude)}:${this.cellOf(place.longitude)}`;
    const cell = this.cells.get(key);
    if (cell) cell.push(item);
    else this.cells.set(key, [item]);
  }

  around(place: Coordinates): T[] {
    const [row, column] = [this.cellOf(place.latitude), this.cellOf(place.longitude)];
    const steps = [-1, 0, 1];
    return steps.flatMap((north) => steps.flatMap((east) => this.cells.get(`${row + north}:${column + east}`) ?? []));
  }

  private cellOf(degrees: number): number {
    return Math.floor(degrees / this.cellDegrees);
  }
}
