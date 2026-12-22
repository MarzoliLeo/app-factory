import { useDeferredValue, useEffect, useState, useSyncExternalStore } from "react";

import { EVENTS_AT_A_TIME, isWhole, type EventContent, type EventListing, type EventOutline } from "../models/event-listing";
import { eventContents } from "../services/search/event-contents";

/** The event whole, when its content is here: undefined until then, null when it no longer exists. */
type Complete = (event: EventOutline) => EventListing | null | undefined;

/** Puts outlines and contents together; the component is drawn again as contents arrive. */
export function useEventContents(): Complete {
  useSyncExternalStore(eventContents.subscribe, () => eventContents.version, () => 0);
  return complete;
}

/** The events put together, by outline: always the same object, so the cards already drawn are not drawn again. */
const wholeEvents = new WeakMap<EventOutline, { content: EventContent; whole: EventListing }>();

const complete: Complete = (event) => {
  if (isWhole(event)) return event;
  const content = eventContents.get(event.id);
  if (!content) return content;
  const known = wholeEvents.get(event);
  if (known?.content === content) return known.whole;
  const whole = { ...event, ...content };
  wholeEvents.set(event, { content, whole });
  return whole;
};

/** These events whole, once all of them are here (null until then): asked for at once. */
export function useWholeEvents(events: EventOutline[]): EventListing[] | null {
  const complete = useEventContents();
  const whole = events.map(complete);
  const missing = events.filter((_, index) => whole[index] === undefined).map((event) => event.id);
  // At every drawing: asking again for what is on its way does nothing, and what failed is asked again.
  useEffect(() => eventContents.want(missing));
  return missing.length > 0 ? null : whole.filter((event) => event != null);
}

/**
 * A long list a piece at a time: the events from the top that are here, and the ref of an element to put after them. As
 * it comes within reach the next piece is asked for, many screens before the visitor can get there.
 */
export function useGrowingList(events: EventOutline[]): { ready: EventListing[]; more: boolean; end: (element: Element | null) => void } {
  const complete = useEventContents();
  const [element, end] = useState<Element | null>(null);
  const [near, setNear] = useState(false);
  const ready: EventListing[] = [];
  let count = 0;
  for (; count < events.length; count++) {
    const event = complete(events[count]);
    if (event === undefined) break;
    if (event) ready.push(event);
  }

  useEffect(() => {
    if (!element) return;
    const observer = new IntersectionObserver(([entry]) => setNear(entry.isIntersecting), { rootMargin: `0px 0px ${AHEAD_PX}px` });
    observer.observe(element);
    return () => {
      observer.disconnect();
      setNear(false);
    };
  }, [element]);
  // New cards are drawn in the free moments of the browser: scrolling does not stumble.
  const drawn = useDeferredValue(ready.length);
  useEffect(() => {
    // Measured again: right after new cards the observer has not noticed yet that the end moved away.
    if (!near || !element || drawn < ready.length || element.getBoundingClientRect().top > window.innerHeight + AHEAD_PX) return;
    eventContents.want(events.slice(count, count + EVENTS_AT_A_TIME).map((event) => event.id));
  });
  return { ready: ready.slice(0, drawn), more: drawn < ready.length || count < events.length, end };
}

/** Some twenty cards on a phone: time enough for a request, even scrolling fast. */
const AHEAD_PX = 6000;
