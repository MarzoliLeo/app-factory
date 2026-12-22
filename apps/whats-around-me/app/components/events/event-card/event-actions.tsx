import { buttonVariants } from "@heroui/react";

import type { Event } from "../../../models/event";
import { hasExactPlace } from "../../../models/event-gaps";
import { useMessages } from "../../../hooks/use-messages";
import { useReportEngagement } from "../../../hooks/use-report-engagement";
import { NavigateIcon } from "../../icons";
import { directionsUrl } from "../../../models/directions-url";

type Props = {
  event: Pick<Event, "id" | "latitude" | "longitude" | "venueName" | "address">;
  /** Extra layout classes, e.g. "flex-1" when the heart stands next to it. */
  className?: string;
};

/** Directions (Google Maps, in a new tab), styled as the primary HeroUI button. */
export function EventActions({ event, className = "" }: Props) {
  const t = useMessages();
  const report = useReportEngagement();
  return (
    <a
      href={directionsUrl(event)}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => report(event.id, "directions")}
      className={buttonVariants({ variant: "primary", size: "lg", fullWidth: true, className: `h-12.5 text-[1.0625rem] font-bold ${className}` })}
    >
      <NavigateIcon className="size-4.5" />
      {hasExactPlace(event) ? t.directions : t.directionsToCentre}
    </a>
  );
}
