import { useSyncExternalStore } from "react";

const noSubscription = () => () => {};

/**
 * False while the server renders the page (and during hydration), true in the browser afterwards.
 * For parts that are hidden at first and costly to render: the server skips them, the browser adds them right after.
 */
export function useHydrated(): boolean {
  return useSyncExternalStore(noSubscription, () => true, () => false);
}
