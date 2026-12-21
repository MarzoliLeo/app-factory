import { ORGANISER_SOURCE } from "../../models/event-submission";
import { isSameEvent, titleWords, type ComparableEvent } from "./same-event";

export interface DuplicateCandidate extends ComparableEvent {
  hasImage: boolean;
  hasDescription: boolean;
  /** The event this one is hidden behind, as stored now. */
  duplicateOf: string | null;
}

/** A change to write: which event the first one is hidden behind, or null to show it again. */
export interface DuplicateMark {
  id: string;
  duplicateOf: string | null;
}

interface Kept {
  event: DuplicateCandidate;
  words: Set<string>;
}

/** Side of a square of the grid: at least MAX_DISTANCE_KM in both directions at our latitudes (0.05° ≈ 4 × 5.5 km). */
const CELL_DEGREES = 0.05;

/**
 * Finds the events that different sources publish twice and returns only the marks that changed. Of each pair the
 * organiser's own is shown, otherwise the richer one (picture, then description). Nothing is deleted: when
 * the shown one disappears the other comes back.
 * A grid keeps it fast: each event is compared only with those in its own square and in the eight around it.
 */
export function findDuplicateMarks(candidates: DuplicateCandidate[]): DuplicateMark[] {
  const known = new Set(candidates.map((event) => event.id));
  const grid = new Map<string, Kept[]>();
  const marks: DuplicateMark[] = [];

  for (const event of [...candidates].sort(richestFirst)) {
    // Hidden behind an event outside the area being looked at: nothing here can say otherwise.
    if (event.duplicateOf !== null && !known.has(event.duplicateOf)) continue;
    const words = titleWords(event.title);
    const original = neighbours(grid, event).find((kept) => isSameEvent(event, kept.event, [words, kept.words]));
    const duplicateOf = original?.event.id ?? null;
    if (duplicateOf === null) addTo(grid, { event, words });
    if (duplicateOf !== event.duplicateOf) marks.push({ id: event.id, duplicateOf });
  }
  return marks;
}

/** The id decides between equals, so the same events always give the same answer. */
function richestFirst(a: DuplicateCandidate, b: DuplicateCandidate): number {
  const richness = (event: DuplicateCandidate) => (event.source === ORGANISER_SOURCE ? 4 : 0) + (event.hasImage ? 2 : 0) + (event.hasDescription ? 1 : 0);
  return richness(b) - richness(a) || (a.id < b.id ? -1 : 1);
}

const cellOf = (degrees: number) => Math.floor(degrees / CELL_DEGREES);

function addTo(grid: Map<string, Kept[]>, kept: Kept): void {
  const key = `${cellOf(kept.event.latitude)}:${cellOf(kept.event.longitude)}`;
  const cell = grid.get(key);
  if (cell) cell.push(kept);
  else grid.set(key, [kept]);
}

function neighbours(grid: Map<string, Kept[]>, event: DuplicateCandidate): Kept[] {
  const [row, column] = [cellOf(event.latitude), cellOf(event.longitude)];
  const around = [-1, 0, 1];
  return around.flatMap((north) => around.flatMap((east) => grid.get(`${row + north}:${column + east}`) ?? []));
}
