import { useEffect, useRef, useState } from "react";

import { useMessages } from "../../../hooks/use-messages";
import type { EventImage } from "../../../models/event";
import { EventPlaceholderIcon } from "../../icons";

type Props = {
  image: EventImage | null;
  /** Size and shape of the frame, e.g. "size-18 rounded-field". */
  className: string;
  /**
   * Where to say "Illustrative image" on our generated images, e.g. "right-2.5 bottom-2.5"; left out on frames too small
   * to read it (map pins).
   */
  labelAt?: string;
};

type LoadState = "loading" | "loaded" | "failed";

/**
 * The event's picture: our illustrative image or the organiser's own. While it downloads the frame shimmers, then the
 * picture comes into focus. Without a picture, or if it fails to load, a placeholder icon takes its place.
 */
export function EventPhoto({ image, className, labelAt }: Props) {
  // A new picture (another event, another language) starts again from "loading".
  return <Photo key={image?.url ?? "none"} image={image} className={className} labelAt={labelAt} />;
}

function Photo({ image, className, labelAt }: Props) {
  const t = useMessages();
  const [state, setState] = useState<LoadState>("loading");
  const picture = useRef<HTMLImageElement>(null);

  // Listened to on the element itself: React's onLoad misses pictures that finish while the page is
  // coming alive (they stayed invisible). A picture already finished is read at once.
  useEffect(() => {
    const element = picture.current;
    if (!element) return;
    const settle = () => setState(element.naturalWidth > 0 ? "loaded" : "failed");
    if (element.complete) {
      settle();
      return;
    }
    element.addEventListener("load", settle);
    element.addEventListener("error", settle);
    return () => {
      element.removeEventListener("load", settle);
      element.removeEventListener("error", settle);
    };
  }, []);

  if (!image || state === "failed") {
    return (
      <div className={`photo-placeholder grid place-items-center bg-accent-soft text-accent-soft-foreground ${className}`}>
        <EventPlaceholderIcon className="size-7" />
      </div>
    );
  }

  return (
    <div className={`photo-frame relative overflow-hidden bg-border ${className}`} data-state={state}>
      <img
        ref={picture}
        src={image.url}
        alt=""
        width={image.width ?? undefined}
        height={image.height ?? undefined}
        loading="lazy"
        decoding="async"
        className="event-photo size-full object-cover"
      />
      {labelAt && image.illustrative && (
        <span className={`pointer-events-none absolute ${labelAt} rounded-full bg-black/55 px-2 py-0.5 text-[0.6875rem] leading-4 font-medium text-white backdrop-blur-sm`}>
          {t.illustrativeImage}
        </span>
      )}
    </div>
  );
}
