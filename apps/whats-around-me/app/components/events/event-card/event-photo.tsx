import { useEffect, useRef, useState } from "react";

import { useMessages } from "../../../hooks/use-messages";
import type { EventImage } from "../../../models/event";
import { EventPlaceholderIcon } from "../../icons";

type Props = {
  image: EventImage | null;
  /** Size and shape of the frame, e.g. "size-18 rounded-field". */
  className: string;
  /**
   * Where our generated images say that they are not photos of the event, e.g. "right-2 bottom-2". Left out on frames
   * too small for the words (map pins).
   */
  noteAt?: string;
  /** Where there is room, the note says it in full. */
  fullNote?: boolean;
};

type LoadState = "loading" | "loaded" | "failed";

/**
 * The event's picture: our illustrative image or the organiser's own. While it downloads the frame shimmers, then the
 * picture comes into focus. Without a picture, or if it fails to load, a placeholder icon takes its place.
 */
export function EventPhoto({ image, className, noteAt, fullNote }: Props) {
  // A new picture (another event, another language) starts again from "loading".
  return <Photo key={image?.url ?? "none"} image={image} className={className} noteAt={noteAt} fullNote={fullNote} />;
}

function Photo({ image, className, noteAt, fullNote = false }: Props) {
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
      {noteAt && image.illustrative && (
        <span className={`pointer-events-none absolute z-10 rounded-full bg-black/60 px-2.5 py-1 text-xs leading-none font-medium text-white ${noteAt}`}>
          {fullNote ? t.illustrativeImageInfo : t.illustrativeImage}
        </span>
      )}
    </div>
  );
}
