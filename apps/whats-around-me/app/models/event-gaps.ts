import { startDayOnly } from "./data-source";
import type { Event } from "./event";

/** What the source does not say about an event. The app tells the person, instead of showing a guess as a fact. */
export type EventGap = "duration" | "times" | "place";

/** In the order they are told. */
export function eventGaps(event: Pick<Event, "source" | "openingHours" | "venueName" | "address" | "organiser">): EventGap[] {
  const gaps: EventGap[] = [];
  if (startDayOnly(event.source.provider)) gaps.push("duration");
  if (!event.openingHours) gaps.push("times");
  if (!hasExactPlace(event)) gaps.push("place");
  return gaps;
}

/** "20900 Monza MB", "8001 Zürich": a number, but of the whole town. */
const POSTCODE = /\b\d{5}\b|\b\d{4}\b(?=\s+\p{Lu})/gu;
/** The words that make a street address, in Italian, German and French. */
const STREET = /\b(via|viale|v\.le|vicolo|piazza|piazzale|piazzetta|p\.zza|corso|largo|strada|borgo|contrada|lungomare|galleria|parco|località|loc\.|platz|weg|gasse|rue|route|avenue|chemin|place|quai)\b|(strasse|straße|platz|gasse|weg)\b/i;

/**
 * False when all we know is the town ("Faenza"): then the coordinates are those of its centre, so distance and
 * directions are approximate. In doubt we say so: an exact distance to the wrong place is the worse mistake.
 * An organiser chose the place on the map themselves (PlaceFields refuses a plain town).
 */
export function hasExactPlace({ venueName, address, organiser }: Pick<Event, "venueName" | "address" | "organiser">): boolean {
  return Boolean(organiser) || venueName !== null || (address !== null && (/\d/.test(address.replace(POSTCODE, "")) || STREET.test(address)));
}
