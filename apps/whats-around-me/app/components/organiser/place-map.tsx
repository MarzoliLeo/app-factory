import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { useTheme } from "../../hooks/use-theme";
import type { Coordinates } from "../../models/location";
import type { StillMap } from "../map/still-map";
import { DateSign } from "../events/event-card/date-sign";

/** The spot found, with the event's day on it as on the real map: to see at a glance whether it is the right one. */
export function PlaceMap({ at, day, label }: { at: Coordinates; day: string | undefined; label: string }) {
  const container = useRef<HTMLDivElement>(null);
  const [map, setMap] = useState<StillMap | null>(null);
  const theme = useTheme();
  const { latitude, longitude } = at;
  const start = useRef(at);

  useEffect(() => {
    let left = false;
    let opened: StillMap | null = null;
    // Without the map (no network) the words and the link above still say where it is.
    void openStillMap(container.current!, start.current).then(
      (made) => {
        opened = made;
        if (left) made.close();
        else setMap(made);
      },
      () => {},
    );
    return () => {
      left = true;
      opened?.close();
    };
  }, []);
  useEffect(() => map?.show({ latitude, longitude }), [map, latitude, longitude]);
  useEffect(() => map?.recolour(theme), [map, theme]);

  return (
    <div role="img" aria-label={label} className="animate-fade-in relative h-52 overflow-hidden rounded-card bg-default md:h-60">
      <div ref={container} className="size-full" />
      {map && day && createPortal(<DateSign day={day} />, map.pin)}
    </div>
  );
}

/** Fixed at build: MapLibre stays out of the Worker (as in pages/map.tsx). */
const openStillMap = (container: HTMLElement, at: Coordinates): Promise<StillMap> =>
  import.meta.env.SSR ? new Promise(() => {}) : import("../map/still-map").then((module) => module.openStillMap(container, at));
