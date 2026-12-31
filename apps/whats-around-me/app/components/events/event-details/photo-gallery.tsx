import type { EventImage } from "../../../models/event";
import { useMessages } from "../../../hooks/use-messages";
import { photoInStrip, photoStrip, usePhotoStrip } from "../../../hooks/use-photo-strip";
import { StripArrow } from "../../pictures/strip-arrow";
import { WholePhoto } from "./whole-photo";

type Props = {
  /** Two or more. */
  photos: EventImage[];
  className: string;
};

/**
 * The photos of an event side by side, each one opens whole with a tap: swiped on a phone, with arrows where there is a mouse. The dots
 * say how many there are and which one is on screen.
 */
export function PhotoGallery({ photos, className }: Props) {
  const t = useMessages().gallery;
  const { strip, current, go, onScroll } = usePhotoStrip();

  return (
    <div role="group" aria-label={t.label(photos.length)} className={`group relative ${className}`}>
      <div ref={strip} onScroll={onScroll} className={photoStrip}>
        {photos.map((photo) => (
          <div key={photo.url} className={photoInStrip}>
            <WholePhoto image={photo} className="h-full" />
          </div>
        ))}
      </div>
      <StripArrow side="left" label={t.previous} hidden={current === 0} onPress={() => go(current - 1)} />
      <StripArrow side="right" label={t.next} hidden={current === photos.length - 1} onPress={() => go(current + 1)} />
      <p className="pointer-events-none absolute inset-x-0 bottom-10 flex justify-center">
        <span className="flex gap-1.5 rounded-full bg-black/55 px-2.5 py-2">
          {photos.map((photo, index) => (
            <span key={photo.url} className={`h-1.5 rounded-full bg-white transition-all duration-300 ${index === current ? "w-4" : "w-1.5 opacity-55"}`} />
          ))}
        </span>
        <span className="sr-only" aria-live="polite">
          {t.position(current + 1, photos.length)}
        </span>
      </p>
    </div>
  );
}
