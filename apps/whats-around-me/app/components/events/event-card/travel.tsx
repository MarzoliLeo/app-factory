import type { TravelEstimate, TravelMode } from "../../../models/event-listing";
import { useMessages } from "../../../hooks/use-messages";
import { formatMinutes } from "../../../i18n/format";
import { CarIcon, WalkIcon } from "../../icons";

/** "12 min a piedi" / "43 min in auto". */
export function useTravelText(travel: TravelEstimate): string {
  const t = useMessages();
  const time = formatMinutes(travel.minutes);
  return travel.mode === "walking" ? t.walking(time) : t.driving(time);
}

export function TravelIcon({ mode }: { mode: TravelMode }) {
  return mode === "walking" ? <WalkIcon /> : <CarIcon />;
}
