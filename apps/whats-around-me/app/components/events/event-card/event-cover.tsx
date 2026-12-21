import type { EventImage } from "../../../models/event";
import { EventPhoto } from "./event-photo";

type Props = {
  image: EventImage | null;
  /** The date sign, laid on the lower corner of the picture. */
  sign: React.ReactNode;
  /** What else stands on the picture, e.g. the heart. */
  children?: React.ReactNode;
};

/** The top of an event's card: its picture in large, with the date sign half on it, half on the page below. */
export function EventCover({ image, sign, children }: Props) {
  return (
    <div className="relative">
      <EventPhoto image={image} className="aspect-[5/3] w-full rounded-card" labelAt="right-2.5 bottom-2.5" />
      {children}
      <div className="absolute -bottom-3.5 left-3.5 rounded-[11px] bg-background p-[3px]">{sign}</div>
    </div>
  );
}

/** Room for the sign on the left of the text under the cover. */
export const besideSign = "pt-2.5 pr-1 pl-23";
