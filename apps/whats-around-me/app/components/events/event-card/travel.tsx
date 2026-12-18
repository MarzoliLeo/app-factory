import type { EventListing, TravelMode } from "../../../models/event-listing";
import { hasExactPlace } from "../../../models/event-gaps";
import { useLocale, useMessages } from "../../../hooks/use-messages";
import { formatKm, formatMinutes } from "../../../i18n/format";
import { CarIcon, WalkIcon } from "../../icons";

/** "12 min a piedi" / "43 min in auto". */
export function useTravelText({ mode, minutes }: EventListing["travel"]): string {
  const t = useMessages();
  const time = formatMinutes(minutes);
  return mode === "walking" ? t.walking(time) : t.driving(time);
}

/** "14 km, 25 min in auto"; only "circa 14 km" when the source gives just the town: minutes would be invented. */
export function useDistanceText(event: EventListing): string {
  const locale = useLocale();
  const travelText = useTravelText(event.travel);
  const approximate = useApproximateDistance(event.distanceKm);
  return hasExactPlace(event) ? `${formatKm(event.distanceKm, locale)}, ${travelText}` : approximate;
}

/** "circa 14 km", "vicino": measured from the centre of the town. */
export function useApproximateDistance(distanceKm: number): string {
  const t = useMessages();
  const locale = useLocale();
  return distanceKm < 1 ? t.nearby : t.about(formatKm(Math.round(distanceKm), locale));
}

export function TravelIcon({ mode }: { mode: TravelMode }) {
  return mode === "walking" ? <WalkIcon /> : <CarIcon />;
}
