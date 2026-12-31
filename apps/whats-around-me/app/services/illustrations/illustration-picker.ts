import type { EventCategory } from "../../models/event";
import { ILLUSTRATIONS, type IllustrationKey } from "../../models/illustration";
import type { Coordinates } from "../../models/location";
import { distanceKm } from "../geo/distance";
import { NearbyGrid } from "../geo/nearby-grid";

/** Events closer than this count as "near": two of the same type here should not look the same. */
export const NEAR_KM = 15;
/** At least NEAR_KM in both directions at our latitudes (0.25° ≈ 19 × 28 km). */
const CELL_DEGREES = 0.25;

export interface PlacedEvent extends Coordinates {
  id: string;
  category: EventCategory;
}

export interface IllustratedEvent extends PlacedEvent {
  illustration: IllustrationKey;
}

/**
 * Chooses an image for each event: of its type, the one used least by the events of the same type nearby, so two
 * events close to each other show different images for as long as there are enough. Among equally used ones the
 * choice comes from the event's id: always the same for the same event, but not always the first of the list.
 * A type without images gives none. Each choice counts for the next ones, so a batch of new events in one village spreads over the images too.
 */
export function pickIllustrations(toAssign: PlacedEvent[], nearby: IllustratedEvent[], catalogue = ILLUSTRATIONS): Map<string, IllustrationKey> {
  const chosen = new Map<string, IllustrationKey>();
  const placed = new Map<EventCategory, NearbyGrid<IllustratedEvent>>();
  const place = (event: IllustratedEvent) => {
    if (!placed.has(event.category)) placed.set(event.category, new NearbyGrid(CELL_DEGREES));
    placed.get(event.category)!.add(event, event);
  };
  nearby.forEach(place);
  for (const event of [...toAssign].sort((a, b) => a.id.localeCompare(b.id))) {
    const candidates = catalogue.of(event.category);
    if (candidates.length === 0) continue;
    const uses = new Map<IllustrationKey, number>();
    for (const other of placed.get(event.category)?.around(event) ?? []) {
      if (distanceKm(event, other) <= NEAR_KM) uses.set(other.illustration, (uses.get(other.illustration) ?? 0) + 1);
    }
    const illustration = leastUsed(candidates, uses, event.id);
    chosen.set(event.id, illustration);
    place({ ...event, illustration });
  }
  return chosen;
}

/**
 * The image of an event published by a person: chosen from its id alone, so the author and the reviewer see, before it is
 * online, the same one everybody will see after.
 */
export function ownIllustration({ id, category }: Pick<PlacedEvent, "id" | "category">, catalogue = ILLUSTRATIONS): IllustrationKey | null {
  const candidates = catalogue.of(category);
  return candidates.length > 0 ? leastUsed(candidates, new Map(), id) : null;
}

function leastUsed(candidates: readonly IllustrationKey[], uses: Map<IllustrationKey, number>, eventId: string): IllustrationKey {
  let best = candidates[0];
  let bestScore = Infinity;
  for (const candidate of candidates) {
    // Uses first; the fraction only breaks ties, differently for every event.
    const score = (uses.get(candidate) ?? 0) + tieBreak(`${eventId}|${candidate}`);
    if (score < bestScore) {
      best = candidate;
      bestScore = score;
    }
  }
  return best;
}

/** A number in [0, 1) that depends only on the text (FNV-1a hash): cheap, and the same on every run. */
function tieBreak(text: string): number {
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index++) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193);
  }
  return (hash >>> 0) / 2 ** 32;
}
