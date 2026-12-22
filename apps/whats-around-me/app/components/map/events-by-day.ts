import type { EventListing } from "../../models/event-listing";

export interface DayOfEvents {
  day: string;
  events: EventListing[];
}

/** The events under the next day each is on, soonest first: how a long list at one spot stays readable. Those already running come apart. */
export function eventsByDay(events: EventListing[]): DayOfEvents[] {
  const days = new Map<string, EventListing[]>();
  for (const event of events) days.set(event.nextDay, [...(days.get(event.nextDay) ?? []), event]);
  return [...days].map(([day, list]) => ({ day, events: list })).sort((a, b) => a.day.localeCompare(b.day));
}
