// What a visitor can narrow a search to: the types of event, the ones published by people, the ones for adults.

import { EVENT_CATEGORIES, type Event, type EventCategory } from "./event";

/** "private": published by a person with an account, not by a source. To a visitor it is one more type of event. */
export type FilterKind = EventCategory | "private";
/** "adults" is not a type but a mark that events of any type can have. */
export type FilterChoice = FilterKind | "adults";

export const FILTER_KINDS: readonly FilterKind[] = [...EVENT_CATEGORIES, "private"];

/** In the order of the panel. */
export const FILTER_CHOICES: readonly FilterChoice[] = [...FILTER_KINDS, "adults"];

/** The address keeps the choices as "kind=music,private". Unknown words are ignored; always in the same order. */
export function readFilter(written: string | null): FilterChoice[] {
  const words = new Set((written ?? "").split(","));
  return FILTER_CHOICES.filter((choice) => words.has(choice));
}

export function writeFilter(choices: readonly FilterChoice[]): string {
  return FILTER_CHOICES.filter((choice) => choices.includes(choice)).join(",");
}

/** The choices after one more, or one fewer. Every type chosen is the same as no type chosen: "all". */
export function withChoice(choices: readonly FilterChoice[], choice: FilterChoice, on: boolean): FilterChoice[] {
  const next = on ? [...choices, choice] : choices.filter((other) => other !== choice);
  return FILTER_KINDS.every((kind) => next.includes(kind)) ? next.filter((other) => other === "adults") : next;
}

/** Any of the chosen types: music + private is all the music and all the private events. "adults" narrows them. */
export function matchesFilter(event: Pick<Event, "category" | "organiser" | "adultsOnly">, choices: readonly FilterChoice[]): boolean {
  if (choices.includes("adults") && !event.adultsOnly) return false;
  const kinds = choices.filter((choice) => choice !== "adults");
  return kinds.length === 0 || kinds.includes(event.category) || (kinds.includes("private") && Boolean(event.organiser));
}
