// What a visitor can narrow a search to: the types of event, the ones published by people, the ones for adults.

import { EVENT_CATEGORIES, type Event, type EventCategory } from "./event";

/** "private": published by a person with an account, not by a source. */
export const FILTER_GROUPS = ["private", "adults"] as const;
export type FilterGroup = (typeof FILTER_GROUPS)[number];
export type FilterChoice = EventCategory | FilterGroup;

/** In the order of the panel. */
export const FILTER_CHOICES: readonly FilterChoice[] = [...EVENT_CATEGORIES, ...FILTER_GROUPS];

/** The address keeps the choices as "kind=music,private". Unknown words are ignored; always in the same order. */
export function readFilter(written: string | null): FilterChoice[] {
  const words = new Set((written ?? "").split(","));
  return FILTER_CHOICES.filter((choice) => words.has(choice));
}

export function writeFilter(choices: readonly FilterChoice[]): string {
  return FILTER_CHOICES.filter((choice) => choices.includes(choice)).join(",");
}

/** Any of the chosen types; "private" and "adults" narrow them: music + private is the music published by people. */
export function matchesFilter(event: Pick<Event, "category" | "organiser" | "adultsOnly">, choices: readonly FilterChoice[]): boolean {
  if (choices.includes("private") && !event.organiser) return false;
  if (choices.includes("adults") && !event.adultsOnly) return false;
  const types = EVENT_CATEGORIES.filter((category) => choices.includes(category));
  return types.length === 0 || types.includes(event.category);
}
