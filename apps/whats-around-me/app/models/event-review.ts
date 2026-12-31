// What people say of an event they went to: the rules of what counts, in which order it is read, and who can write.

export const STARS = [5, 4, 3, 2, 1] as const;
export type Stars = (typeof STARS)[number];

export const MAX_REVIEW_TEXT = 1000;

export interface EventReview {
  id: string;
  stars: Stars;
  text: string | null;
  /** See signatureOf. */
  authorName: string;
  /** YYYY-MM-DD. */
  day: string;
}

export interface ReviewSummary {
  count: number;
  /** Null below MIN_FOR_AVERAGE: one or two opinions are not an average yet. */
  average: number | null;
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
  /** How theirs would be signed; null when signed out. */
  signature: string | null;
}

/** What can be wrong in the form; each has its own message (i18n: reviews.errors). */
export type ReviewField = "stars" | "text";
/** Why a review that is well written is refused. */
export type ReviewRefusal = "notStarted" | "ownEvent" | "tooMany";

/**
 * How a review is signed: accounts have no name, and everyone reads the reviews, so of the email only its beginning is shown.
 */
export function signatureOf(email: string): string {
  const name = email.split("@")[0];
  return `${name.slice(0, name.length > 3 ? 2 : 1)}•••`;
}

const MIN_FOR_AVERAGE = 3;

export function summaryOf(counts: ReadonlyMap<number, number>): ReviewSummary {
  const byStars = STARS.map((stars) => ({ stars, count: counts.get(stars) ?? 0 }));
  const count = byStars.reduce((sum, row) => sum + row.count, 0);
  const total = byStars.reduce((sum, row) => sum + row.stars * row.count, 0);
  return { count, average: count < MIN_FOR_AVERAGE ? null : Math.round((total / count) * 10) / 10, byStars };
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
