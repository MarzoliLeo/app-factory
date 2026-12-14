import { useMessages } from "../../hooks/use-messages";
import { MAP_DISTANCES_KM, type MapDistance } from "./map-distance";

type Props = {
  value: MapDistance | null;
  /** The chosen distance, or null when the chosen one is tapped again (no filter). */
  onChange: (distance: MapDistance | null) => void;
};

/**
 * "How far?": one chip per distance. Choosing one keeps only the events in that zone and moves the map onto it;
 * tapping the chosen one again removes the filter and the map goes back to its first view.
 * The filter works in the browser on the events already found: no new request to the server.
 */
export function MapDistanceFilter({ value, onChange }: Props) {
  const t = useMessages();
  return (
    <div role="group" aria-label={t.map.distanceLabel} className="map-distance animate-fade-in flex items-center gap-1.5">
      <span aria-hidden className="mr-0.5 text-xs font-bold tracking-wider text-ink-muted uppercase">{t.map.within}</span>
      {MAP_DISTANCES_KM.map((km) => (
        <button
          key={km}
          type="button"
          aria-pressed={value === km}
          onClick={() => onChange(value === km ? null : km)}
          className="rounded-full border border-line-strong px-2.5 py-1 text-sm whitespace-nowrap font-semibold transition-[background-color,border-color,color,transform] hover:border-accent active:scale-95 aria-pressed:border-accent aria-pressed:bg-accent aria-pressed:text-on-accent"
        >
          {t.map.withinKm(km)}
        </button>
      ))}
    </div>
  );
}
