import { ORGANISER_SOURCE } from "../../models/event-submission";
import { NearbyGrid } from "../geo/nearby-grid";
import { isSameEvent, titleWords, type ComparableEvent } from "./same-event";

export interface DuplicateCandidate extends ComparableEvent {
  /** Characters of the description; 0 without one. */
  descriptionLength: number;
  /** How many of these the source gives: opening hours, venue, address, free or paid. */
  facts: number;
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

/** From here on a description says what happens, not only the title again. */
const FULL_DESCRIPTION = 200;
/** Side of a square of the grid: at least MAX_DISTANCE_KM in both directions at our latitudes (0.05° ≈ 4 × 5.5 km). */
const CELL_DEGREES = 0.05;

/**
 * Finds the events that different sources publish twice and returns only the marks that changed. Of each pair the
 * organiser's own is shown, otherwise the one that tells more (see richness). Nothing is deleted: when the shown one disappears the other comes back.
 * A grid keeps it fast: each event is compared only with those in its own square and in the eight around it.
 */
export function findDuplicateMarks(candidates: DuplicateCandidate[]): DuplicateMark[] {
  const known = new Set(candidates.map((event) => event.id));
  const grid = new NearbyGrid<Kept>(CELL_DEGREES);
  const marks: DuplicateMark[] = [];

  for (const event of [...candidates].sort(richestFirst)) {
    // Hidden behind an event outside the area being looked at: nothing here can say otherwise.
    if (event.duplicateOf !== null && !known.has(event.duplicateOf)) continue;
    const words = titleWords(event.title);
    const original = grid.around(event).find((kept) => isSameEvent(event, kept.event, [words, kept.words]));
    const duplicateOf = original?.event.id ?? null;
    if (duplicateOf === null) grid.add(event, { event, words });
    if (duplicateOf !== event.duplicateOf) marks.push({ id: event.id, duplicateOf });
  }
  return marks;
}

/** The id decides between equals, so the same events always give the same answer. */
function richestFirst(a: DuplicateCandidate, b: DuplicateCandidate): number {
  return Number(b.source === ORGANISER_SOURCE) - Number(a.source === ORGANISER_SOURCE) || richness(b) - richness(a) || b.descriptionLength - a.descriptionLength || (a.id < b.id ? -1 : 1);
}

/** What a person reads in the card. A real description counts as two facts, a single line as one. The source's picture is not shown, so it does not count. */
function richness({ descriptionLength, facts }: DuplicateCandidate): number {
  return facts + (descriptionLength >= FULL_DESCRIPTION ? 2 : descriptionLength > 0 ? 1 : 0);
}
