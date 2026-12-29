import type { Submission } from "./event-submission";

/**
 * Online or waiting for the reviewer (it then goes on top as soon as it is online), and not over. Events for adults are
 * never put in front of everyone.
 */
export function canBeFeatured({ status, details }: Submission, today: string): boolean {
  return status !== "rejected" && details.lastDay >= today && !details.adultsOnly;
}
