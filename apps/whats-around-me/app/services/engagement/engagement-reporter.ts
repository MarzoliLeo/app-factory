import type { EngagementAction } from "../../models/engagement";
import type { Engagement } from "./engagement-input";

// Runs in the visitor's browser: tells the server that an event was opened, saved or followed. Nothing about the person.

/** Each action on an event counts once per page load: opening and closing the same event ten times is one interest. */
const reported = new Set<string>();

export function reportEngagement(eventId: string, action: EngagementAction): void {
  const key = `${action} ${eventId}`;
  if (reported.has(key)) return;
  reported.add(key);
  const engagement: Engagement = { eventId, action };
  // sendBeacon survives leaving the page, which is what "website" and "directions" do. Lost if refused: only a count.
  navigator.sendBeacon?.("/engagement", JSON.stringify(engagement));
}
