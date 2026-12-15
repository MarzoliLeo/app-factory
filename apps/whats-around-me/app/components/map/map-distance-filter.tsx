import { ToggleButton } from "@heroui/react";

import { useMessages } from "../../hooks/use-messages";
import { MAP_DISTANCES_KM, type MapDistance } from "./map-distance";

type Props = {
  value: MapDistance | null;
  /** The chosen distance, or null when the chosen one is tapped again (no filter). */
  onChange: (distance: MapDistance | null) => void;
};

/**
 * "How far?": one HeroUI ToggleButton per distance. Choosing one keeps only the events in that zone and moves the map
 * onto it; tapping the chosen one again removes the filter and the map goes back to its first view.
 * Separate toggles rather than a ToggleButtonGroup: a group of one choice is a radio group to screen readers,
 * and a radio button cannot be switched off again. The filter works in the browser: no new request to the server.
 */
export function MapDistanceFilter({ value, onChange }: Props) {
  const t = useMessages();
  return (
    <div role="group" aria-label={t.map.distanceLabel} className="map-distance animate-fade-in flex items-center gap-1.5 overflow-x-auto">
      <span aria-hidden className="mr-0.5 text-xs text-muted">
        {t.map.within}
      </span>
      {MAP_DISTANCES_KM.map((km) => (
        <ToggleButton key={km} size="sm" isSelected={value === km} onChange={(on) => onChange(on ? km : null)} className="shrink-0">
          {t.map.withinKm(km)}
        </ToggleButton>
      ))}
    </div>
  );
}
