import type { Event } from "../models/event";
import type { Messages } from "./messages";

/** What an event is, in a few words: "Music", "Private event, Music, 18+". */
export function eventKind(event: Pick<Event, "category" | "organiser" | "adultsOnly">, t: Messages): string {
  // "Private event, Event" would say the same thing twice.
  const type = event.organiser && event.category === "other" ? null : t.category[event.category];
  return [event.organiser && t.filter.privateEvent, type, event.adultsOnly && t.adults.mark].filter(Boolean).join(", ");
}
