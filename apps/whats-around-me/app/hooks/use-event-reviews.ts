import { useEffect } from "react";
import { useFetcher } from "react-router";

import type { EventReviews } from "../models/event-review";

/** The reviews of the open event, asked for when it opens; undefined until they arrive. */
export function useEventReviews(eventId: string): EventReviews | undefined {
  const { load, data } = useFetcher<EventReviews>();
  useEffect(() => void load(`/event-reviews?event=${encodeURIComponent(eventId)}`), [load, eventId]);
  return data;
}
