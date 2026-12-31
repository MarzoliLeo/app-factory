// What people say of an event they went to: the rules of what counts, in which order it is read, and who can write.

import type { StoredPicture } from "./stored-picture";

export const STARS = [5, 4, 3, 2, 1] as const;
export type Stars = (typeof STARS)[number];

export const MAX_REVIEW_TEXT = 1000;
export const MAX_REVIEW_PHOTOS = 4;

export interface EventReview {
  id: string;
  stars: Stars;
  text: string | null;
  photos: StoredPicture[];
  /** See authorNumber. */
  author: number;
  /** YYYY-MM-DD. */
  day: string;
}

/** A photo with the review it comes from. */
export interface ReviewPhoto {
  photo: StoredPicture;
  review: EventReview;
}

export interface ReviewSummary {
  count: number;
  /** 0 when there are none. */
  average: number;
  /** How many of each, five stars first. Every review counts, whatever it says. */
  byStars: { stars: Stars; count: number }[];
}

/** What the open event receives (pages/event-reviews.ts). */
export interface EventReviews {
  summary: ReviewSummary;
  /** The latest first. */
  reviews: EventReview[];
  /** The visitor's own one. */
  mine: EventReview | null;
  /** Why the visitor cannot write one, or null when they can. */
  refusal: ReviewRefusal | null;
  /** The visitor's own number, for how theirs would be signed; null when signed out. */
  author: number | null;
}

/** What can be wrong in the form; each has its own message (i18n: reviews.errors). */
export type ReviewField = "stars" | "text" | "photos";
/** Why a review that is well written is refused. */
export type ReviewRefusal = "notStarted" | "ownEvent" | "tooMany";

/**
 * Accounts have no name and everyone reads the reviews, so nothing of the email or of the account is shown: only a number
 * worked out from its id, always the same for the same person, which the pages turn into a nickname and a colour
 * (i18n/nicknames.ts). FNV-1a, 32 bits.
 */
export function authorNumber(userId: string): number {
  let number = 0x811c9dc5;
  for (const letter of userId) number = Math.imul(number ^ letter.charCodeAt(0), 0x01000193) >>> 0;
  return number;
}

/** A photo of a review: "reviews/<review id>/<random>.jpg" in the picture store. */
export function reviewPhotoUrl({ key }: StoredPicture): string {
  return `/review-photos/${key.slice(REVIEW_PHOTOS_FOLDER.length + 1)}`;
}
export const REVIEW_PHOTOS_FOLDER = "reviews";

export function summaryOf(counts: ReadonlyMap<number, number>): ReviewSummary {
  const byStars = STARS.map((stars) => ({ stars, count: counts.get(stars) ?? 0 }));
  const count = byStars.reduce((sum, row) => sum + row.count, 0);
  const total = byStars.reduce((sum, row) => sum + row.stars * row.count, 0);
  return { count, average: count === 0 ? 0 : Math.round((total / count) * 10) / 10, byStars };
}

/** All the photos, in the order of their reviews. */
export function photosOf(reviews: EventReview[]): ReviewPhoto[] {
  return reviews.flatMap((review) => review.photos.map((photo) => ({ photo, review })));
}

const POSITIVE_FROM = 4;
/** After this many positive reviews comes one of the others. */
const POSITIVES_IN_A_ROW = 3;

/**
 * "Positive first" (Leo, 2026-12-30), and the page says so: every third positive review is followed by one of the others,
 * the mildest first. Nothing is hidden: the others all come in the end, and the average counts each one the same.
 */
export function positiveFirst(latestFirst: EventReview[]): EventReview[] {
  const positive = latestFirst.filter(({ stars }) => stars >= POSITIVE_FROM);
  // The sort is stable: among equal stars the latest stays first.
  const others = latestFirst.filter(({ stars }) => stars < POSITIVE_FROM).sort((a, b) => b.stars - a.stars);
  const ordered: EventReview[] = [];
  while (positive.length > 0) {
    const row = positive.splice(0, POSITIVES_IN_A_ROW);
    ordered.push(...row);
    if (row.length === POSITIVES_IN_A_ROW) ordered.push(...others.splice(0, 1));
  }
  return [...ordered, ...others];
}

/** About a kilometre: the same place, even when two sources put the pin at two corners of the same square. */
const PLACE_DECIMALS = 2;
/** A title of one word ("Concerto") says too little to be sure that two events are the same. */
const MIN_WORDS = 2;

/**
 * What a review is about. The other dates of an event, and next year's edition, are other rows with other ids: the same
 * title in the same place is the same subject, so its reviews are there too. Years and edition numbers do not count.
 */
export function reviewSubject(event: { id: string; title: string; latitude: number; longitude: number }): string {
  const words = event.title
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/\b\d+\s*[ªº°^]|\b(19|20)\d\d\b|\bedizion[ei]\b|\bedition\b/g, " ")
    .match(/[\p{L}\d]+/gu);
  if (!words || words.length < MIN_WORDS) return event.id;
  return `${words.join(" ")}|${event.latitude.toFixed(PLACE_DECIMALS)},${event.longitude.toFixed(PLACE_DECIMALS)}`;
}
