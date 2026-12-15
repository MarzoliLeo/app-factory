import { buttonVariants } from "@heroui/react";

import type { EventListing } from "../../../models/event-listing";
import { useMessages } from "../../../hooks/use-messages";
import { NavigateIcon } from "../../icons";
import { directionsUrl } from "../../../models/directions-url";

type Props = {
  event: Pick<EventListing, "latitude" | "longitude">;
  /** Extra layout classes, e.g. "flex-1" when the heart stands next to it. */
  className?: string;
};

/** Directions (Google Maps, in a new tab), styled as the primary HeroUI button. */
export function EventActions({ event, className = "" }: Props) {
  const t = useMessages();
  return (
    <a
      href={directionsUrl(event)}
      target="_blank"
      rel="noopener noreferrer"
      className={buttonVariants({ variant: "primary", size: "lg", fullWidth: true, className: `h-12.5 text-[1.0625rem] font-bold ${className}` })}
    >
      <NavigateIcon className="size-4.5" />
      {t.directions}
    </a>
  );
}
