// Our own illustrative images (docs/event-images.md): photos generated for the app, chosen by event type. Every event
// from a source shows one of these, labelled "Illustrative image", because the sources' photos cannot be used
// commercially. They live in R2 (bucket whats-around-me-sources, folder event-images/) and the app serves them itself.

import type { EventCategory, EventImage } from "./event";

/** A numbered series of images: "fair" with 80 is fair-01 … fair-80. */
type Series = readonly [prefix: string, count: number];

/**
 * The images of each type. To add some: upload them (event-images.md says how) and raise the count, or add a series.
 * Never renumber or remove one: events keep the image they were given.
 */
const SERIES: Record<EventCategory, readonly Series[]> = {
  music: [["music", 80]],
  theatre: [["theatre", 80]],
  film: [["film", 80]],
  art: [["art", 80]],
  fair: [
    ["fair", 80],
    ["fiere", 55],
  ],
  "food-festival": [
    ["food-festival", 79],
    ["sagre", 55],
  ],
  celebration: [
    ["celebration", 80],
    ["luoghi-di-festa", 55],
  ],
  sport: [["sport", 80]],
  family: [["family", 80]],
  other: [
    ["other", 80],
    ["borghi", 55],
    ["eventi-turistici", 55],
  ],
};

/** Every image has this shape (3:2). The first 354 are larger, 1536 × 1024: the browser only needs the proportions. */
export const ILLUSTRATION_WIDTH = 1200;
export const ILLUSTRATION_HEIGHT = 800;

/** "<type>/<name>", e.g. "fair/fiere-03": what the event table keeps in its "illustration" column. */
export type IllustrationKey = `${EventCategory}/${string}`;

/** The images of one type, in a stable order. */
export function illustrationsOf(category: EventCategory): IllustrationKey[] {
  return SERIES[category].flatMap(([prefix, count]) =>
    Array.from({ length: count }, (_, index) => `${category}/${prefix}-${String(index + 1).padStart(2, "0")}` as IllustrationKey),
  );
}

const ALL = new Set<string>(Object.keys(SERIES).flatMap((category) => illustrationsOf(category as EventCategory)));

/** Only the names in the list above: the app never reads any other file of the bucket. */
export function isIllustration(key: string): key is IllustrationKey {
  return ALL.has(key);
}

/** The image's type: an event whose type changes gets a new image. */
export function categoryOf(key: IllustrationKey): EventCategory {
  return key.slice(0, key.indexOf("/")) as EventCategory;
}

/** Where the browser loads it (pages/illustration.ts). */
export function illustrationUrl(key: IllustrationKey): string {
  return `/illustrations/${key}.webp`;
}

/** Where it is in the bucket. */
export function illustrationStorageKey(key: IllustrationKey): string {
  return `event-images/${key}.webp`;
}

/** The picture of an event that shows this illustrative image. */
export function illustrationImage(key: IllustrationKey): EventImage {
  return {
    url: illustrationUrl(key),
    width: ILLUSTRATION_WIDTH,
    height: ILLUSTRATION_HEIGHT,
    credit: null,
    licence: null,
    licenceUrl: null,
    illustrative: true,
  };
}
