// Our own illustrative images (docs/event-images.md): made for the app and labelled "Illustrative image", for the events
// without a picture of their own. Only abstract ones, so nobody can take them for a photo of the event (Leo,
// 2026-12-28). They live in R2 (bucket whats-around-me-sources, folder event-images/) and the app serves them itself.

import { EVENT_CATEGORIES, type EventCategory, type EventImage } from "./event";

/** How many images each type has: "paper-01", "paper-02"… */
type ImagesPerType = Readonly<Partial<Record<EventCategory, number>>>;

/**
 * To add some: upload them (event-images.md says how) and write how many there are. Never renumber one: events keep the
 * image they were given. A type without images shows the placeholder icon.
 */
const PAPER_IMAGES: ImagesPerType = {
  art: 23,
  celebration: 41,
  fair: 31,
  family: 20,
  film: 20,
  "food-festival": 29,
  music: 42,
  other: 73,
  sport: 27,
  theatre: 43,
};

/** Every image has this shape (3:2): the browser needs the proportions. */
export const ILLUSTRATION_WIDTH = 750;
export const ILLUSTRATION_HEIGHT = 500;

/** "<type>/<name>", e.g. "fair/paper-03": what the event table keeps in its "illustration" column. */
export type IllustrationKey = `${EventCategory}/${string}`;

/** The images there are to choose from. */
export class IllustrationCatalogue {
  private readonly byType: ReadonlyMap<EventCategory, readonly IllustrationKey[]>;
  private readonly all: ReadonlySet<string>;

  constructor(images: ImagesPerType) {
    this.byType = new Map(EVENT_CATEGORIES.map((category) => [category, keysOf(category, images[category] ?? 0)]));
    this.all = new Set([...this.byType.values()].flat());
  }

  /** The images of one type, in a stable order; none when the type has no images yet. */
  of(category: EventCategory): readonly IllustrationKey[] {
    return this.byType.get(category) ?? [];
  }

  /** Only the listed names: the app never reads any other file of the bucket. */
  has(key: string | null): key is IllustrationKey {
    return key !== null && this.all.has(key);
  }
}

function keysOf(category: EventCategory, count: number): IllustrationKey[] {
  return Array.from({ length: count }, (_, index) => `${category}/paper-${String(index + 1).padStart(2, "0")}` as const);
}

export const ILLUSTRATIONS = new IllustrationCatalogue(PAPER_IMAGES);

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
