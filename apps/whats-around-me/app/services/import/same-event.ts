import type { EventSchedule } from "../../models/event-schedule";
import { isOnDay } from "../../models/event-schedule";
import type { Coordinates } from "../../models/location";
import { distanceKm } from "../geo/distance";

/** What is needed to tell whether two sources are talking about the same event. */
export interface ComparableEvent extends EventSchedule, Coordinates {
  id: string;
  source: string;
  title: string;
}

/** Two sources place the same event a little apart: one at the venue, the other in the town centre. */
export const MAX_DISTANCE_KM = 3;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Words that say nothing about which event it is. */
const COMMON_WORDS = new Set(
  "il lo la le gli un uno una di del dello della dei degli delle da dal dalla al allo alla ai agli alle in nel nello nella nei con su sul sulla per tra fra ed edizione ma non si the of at and".split(" "),
);

/** "37ª Rassegna di Presepi 2026" → rassegna, presepi: no accents, articles, years or edition numbers. */
export function titleWords(title: string): Set<string> {
  const plain = title.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
  const words = plain.match(/[a-z0-9]+/g) ?? [];
  return new Set(words.filter((word) => word.length > 1 && !COMMON_WORDS.has(word) && !/^(\d{1,4}[ao]?|[ivxl]+)$/.test(word)));
}

/**
 * True when two events of different sources are the same one. Title, dates and place must all agree, because each
 * alone misleads: "Capodanno" is in every town, and in Piacenza "Natale a Piacenza" and "Il Natale nei Teatri di
 * Piacenza" are two events. Either:
 * - same dates, and the words of the shorter title are (almost) all in the longer one;
 * - same words in the title, and at least one day in common.
 * In doubt they stay two: a repeated event is a smaller mistake than a missing one.
 */
export function isSameEvent(a: ComparableEvent, b: ComparableEvent, words = [titleWords(a.title), titleWords(b.title)]): boolean {
  if (a.source === b.source) return false;
  const [wordsA, wordsB] = words;
  const shared = [...wordsA].filter((word) => wordsB.has(word)).length;
  if (shared === 0 || distanceKm(a, b) > MAX_DISTANCE_KM) return false;

  const sameWords = shared === wordsA.size && shared === wordsB.size;
  if (haveSameDates(a, b)) return sameWords || (shared >= 2 && shared / Math.min(wordsA.size, wordsB.size) >= 0.75);
  return sameWords && shared >= 2 && shareADay(a, b);
}

/** First and last day the same, or one day apart: sources disagree on whether the eve counts. */
function haveSameDates(a: EventSchedule, b: EventSchedule): boolean {
  const apart = (from: string, to: string) => Math.abs(Date.parse(from) - Date.parse(to)) / DAY_MS;
  return apart(a.firstDay, b.firstDay) <= 1 && apart(a.lastDay, b.lastDay) <= 1;
}

function shareADay(a: EventSchedule, b: EventSchedule): boolean {
  if (a.days.length > 0) return a.days.some((day) => isOnDay(b, day));
  if (b.days.length > 0) return b.days.some((day) => isOnDay(a, day));
  return a.firstDay <= b.lastDay && b.firstDay <= a.lastDay;
}
