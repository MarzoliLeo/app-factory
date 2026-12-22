import { useEffect } from "react";

/**
 * Downloads the map (code and style) while the person looks at the list, so the Map tab opens at once. Only for who can
 * open it (signed in) and has a search; not on connections asking to save data.
 */
export function usePreloadedMap(likely: boolean): void {
  useEffect(() => {
    if (!likely || (navigator as { connection?: { saveData?: boolean } }).connection?.saveData) return;
    // After the page itself: its pictures come first.
    const timer = setTimeout(() => void preload().catch(() => {}), 1200);
    return () => clearTimeout(timer);
  }, [likely]);
}

/** The server never draws the map: this condition, fixed at build, keeps MapLibre out of the Worker (as in pages/map.tsx). */
const preload = (): Promise<void> =>
  import.meta.env.SSR ? Promise.resolve() : import("../components/map/live-map").then((map) => map.preloadMap());
