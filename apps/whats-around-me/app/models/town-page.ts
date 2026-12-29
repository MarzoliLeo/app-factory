// The addresses of the town pages: /it/lugano, /it/lugano/weekend, /en/lugano/music. They are what Google shows.

import type { Locale } from "../i18n/messages";
import { presetRange } from "./date-presets";
import { defaultRange, type DayRange } from "./day-range";
import type { Event } from "./event";
import { findTown, TOWNS, type Town } from "./towns";

/** What a page of a town is about; "all" is the town's main page. */
export const TOPICS = ["all", "today", "weekend", "exhibitions", "music", "theatre", "family", "free"] as const;
export type Topic = (typeof TOPICS)[number];

const WORDS: Record<Locale, Record<Exclude<Topic, "all">, string>> = {
  it: { today: "oggi", weekend: "weekend", exhibitions: "mostre", music: "musica", theatre: "teatro", family: "famiglie", free: "gratis" },
  en: { today: "today", weekend: "weekend", exhibitions: "exhibitions", music: "music", theatre: "theatre", family: "family", free: "free" },
};

const CATEGORIES = { exhibitions: "art", music: "music", theatre: "theatre", family: "family" } as const;

/** Events within this distance are the town's own: the search looks much farther. */
export const TOWN_RADIUS_KM = 10;
/** With fewer events a page helps nobody: it stays out of Google. */
export const MIN_EVENTS = 5;

export function townPath(locale: Locale, town: Town, topic: Topic = "all"): string {
  return `/${locale}/${town.slug}${topic === "all" ? "" : `/${WORDS[locale][topic]}`}`;
}

/** What React Router adds to the address when the browser asks only for the data of a page. */
const DATA_SUFFIX = /\.data$/;

/** The town page at an address, or null for any other address. */
export function readTownPath(pathname: string): { locale: Locale; town: Town; topic: Topic } | null {
  const [, locale, slug, word, ...rest] = pathname.replace(DATA_SUFFIX, "").replace(/\/$/, "").split("/");
  if ((locale !== "it" && locale !== "en") || rest.length > 0) return null;
  const town = findTown(slug);
  const topic = TOPICS.find((topic) => (topic === "all" ? word === undefined : WORDS[locale][topic] === word));
  return town && topic ? { locale, town, topic } : null;
}

/** The same page in another language; any other address stays as it is. */
export function inLanguage(address: string, locale: Locale): string {
  const page = readTownPath(address.split(/[?#]/)[0]);
  return page ? townPath(locale, page.town, page.topic) : address;
}

export function rangeOf(topic: Topic, today: string): DayRange {
  return topic === "today" || topic === "weekend" ? presetRange(topic, today) : defaultRange(today);
}

export function isAbout(topic: Topic, { category, admission }: Pick<Event, "category" | "admission">): boolean {
  if (topic === "all" || topic === "today" || topic === "weekend") return true;
  return topic === "free" ? admission?.kind === "free" : category === CATEGORIES[topic];
}

/** The filter of the search (models/event-filter.ts) that shows the same kind of events. */
export function filterOf(topic: Topic): string | null {
  return topic in CATEGORIES ? CATEGORIES[topic as keyof typeof CATEGORIES] : null;
}

export function neighboursOf(town: Town, howMany: number): Town[] {
  // Close enough to compare: a degree of longitude is about 0.7 of one of latitude up here.
  const apart = (other: Town) => Math.hypot(other.latitude - town.latitude, (other.longitude - town.longitude) * 0.7);
  return TOWNS.filter((other) => other.slug !== town.slug)
    .sort((a, b) => apart(a) - apart(b))
    .slice(0, howMany);
}
