import { useMessages } from "../../hooks/use-messages";
import { ChoiceChip, chipRow } from "../ui/choice-chip";
import { MAP_DISTANCES_KM, type MapDistance } from "./map-distance";

type Props = {
  value: MapDistance | null;
  /** The chosen distance, or null when the chosen one is tapped again (no filter). */
  onChange: (distance: MapDistance | null) => void;
};

/**
 * "How far?": one chip per distance. Choosing one keeps only the events in that zone and moves the map
 * onto it; tapping the chosen one again removes the filter and the map goes back to its first view.
 * Separate toggles rather than a ToggleButtonGroup: a group of one choice is a radio group to screen readers,
 * and a radio button cannot be switched off again. The filter works in the browser: no new request to the server.
 */
export function MapDistanceFilter({ value, onChange }: Props) {
  const t = useMessages();
  return (
    <div role="group" aria-label={t.map.distanceLabel} className={`animate-fade-in ${chipRow}`}>
      {MAP_DISTANCES_KM.map((km) => (
        <ChoiceChip key={km} onMap isSelected={value === km} onChange={(on) => onChange(on ? km : null)}>
          {t.map.withinKm(km)}
        </ChoiceChip>
      ))}
    </div>
  );
}
