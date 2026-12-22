import { pageData, TEN_MINUTES } from "../page-data-cache";
import type { SearchAnswer } from "./search-answer";

const KEY = "search";

/**
 * In the browser: a search seen in the last minutes, on Events or on the Map, comes from memory. Also runs when the
 * page first loads, to keep that first answer (no extra request: it reuses the server's).
 * A search where a source failed is not kept, so coming back tries again.
 */
export function rememberedSearch<T extends SearchAnswer | { signedIn: false }>(request: Request, load: () => Promise<T>): Promise<T | SearchAnswer> {
  return pageData.remember<T | SearchAnswer>(`${KEY}${new URL(request.url).search}`, load, { maxAgeMs: TEN_MINUTES, keep: isComplete });
}

/** An event saved or not any more: the stored searches show it, and the Saved page is read again. */
export function markSaved(eventId: string, saved: boolean): void {
  pageData.change<SearchAnswer>(KEY, (answer) => {
    if (!("savedIds" in answer)) return answer;
    const others = answer.savedIds.filter((id) => id !== eventId);
    return { ...answer, savedIds: saved ? [...others, eventId] : others };
  });
  pageData.change("/saved", () => null);
}

function isComplete(answer: SearchAnswer | { signedIn: false }): boolean {
  if (!("status" in answer)) return false;
  return answer.status === "idle" || answer.status === "place-not-found" || (answer.status === "found" && !answer.incomplete);
}
