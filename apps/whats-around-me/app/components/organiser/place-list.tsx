import { useMessages } from "../../hooks/use-messages";
import type { AddressMatch } from "../../services/geo/address-finder";
import { PinIcon } from "../icons";

export const PLACE_LIST_ID = "place-list";
export const placeOptionId = (index: number) => `${PLACE_LIST_ID}-${index}`;

type Props = {
  places: AddressMatch[];
  /** The one the arrow keys are on. */
  active: number;
  onPoint: (index: number) => void;
  onChoose: (place: AddressMatch) => void;
};

/** The places found, as a drop-down that continues the "Where" field. The focus stays in the field, which moves `active`. */
export function PlaceList({ places, active, onPoint, onChoose }: Props) {
  const t = useMessages().organiser;
  return (
    <ul
      id={PLACE_LIST_ID}
      role="listbox"
      aria-label={t.choosePlace}
      className="date-panel absolute inset-x-0 top-full z-20 max-h-80 overflow-y-auto rounded-b-control border-t border-border-strong bg-overlay shadow-overlay [scrollbar-width:thin]"
    >
      {places.map((place, index) => (
        <li
          key={`${place.latitude},${place.longitude}`}
          id={placeOptionId(index)}
          role="option"
          aria-selected={index === active}
          // The field keeps the focus: leaving it would close the list before the tap counts.
          onMouseDown={(event) => event.preventDefault()}
          onMouseMove={() => onPoint(index)}
          onClick={() => onChoose(place)}
          className="flex min-h-12 cursor-pointer items-center gap-3 px-3.5 py-2.5 transition-colors aria-selected:bg-default"
        >
          <PinIcon className="size-4 shrink-0 text-accent-soft-foreground" />
          <span className="grid min-w-0">
            <span className="font-semibold">{place.venueName ?? place.address}</span>
            {place.venueName && <span className="text-sm text-muted">{place.address}</span>}
          </span>
        </li>
      ))}
    </ul>
  );
}
