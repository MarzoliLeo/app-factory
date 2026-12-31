import type { EventImage } from "../../../models/event";
import { useAutoTurn } from "../../../hooks/use-auto-turn";
import { useMessages } from "../../../hooks/use-messages";
import { useMouseDrag } from "../../../hooks/use-mouse-drag";
import { photoInStrip, photoStrip, usePhotoStrip } from "../../../hooks/use-photo-strip";
import { WholePhoto } from "./whole-photo";

type Props = {
  /** Two or more. */
  photos: EventImage[];
  className: string;
};

/**
 * The photos of an event side by side, each one opens whole with a tap. They turn by themselves until somebody touches
 * them; then they are swiped, dragged with the mouse or chosen with the dots. No arrows: the one on the left was the
 * same as the one that goes back to the events.
 */
export function PhotoGallery({ photos, className }: Props) {
  const t = useMessages().gallery;
  const { strip, current, go, onScroll } = usePhotoStrip();
  const { isOn, stop } = useAutoTurn({ count: photos.length, current, go });
  const drag = useMouseDrag(strip, go);

  return (
    <div role="group" aria-label={t.label(photos.length)} onPointerDown={stop} onFocus={stop} onWheel={({ deltaX }) => deltaX !== 0 && stop()} className={`relative ${className}`}>
      <div ref={strip} onScroll={onScroll} {...drag} className={`select-none ${photoStrip}`}>
        {photos.map((photo) => (
          <div key={photo.url} className={photoInStrip}>
            <WholePhoto image={photo} className="h-full" />
          </div>
        ))}
      </div>
      <div className="pointer-events-none absolute inset-x-0 bottom-9 flex justify-center">
        <div className="pointer-events-auto flex rounded-full bg-black/55 px-1.5">
          {photos.map((photo, index) => (
            <button
              key={photo.url}
              type="button"
              aria-label={t.position(index + 1, photos.length)}
              aria-current={index === current || undefined}
              onClick={() => go(index)}
              className="group/dot cursor-pointer rounded-full px-1 py-2.5 focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white"
            >
              <span className={`block h-1.5 rounded-full bg-white transition-all duration-300 ${index === current ? "w-4" : "w-1.5 opacity-55 group-hover/dot:opacity-100"}`} />
            </button>
          ))}
        </div>
        {/* Read aloud only when the person turns them. */}
        <span className="sr-only" aria-live={isOn ? "off" : "polite"}>
          {t.position(current + 1, photos.length)}
        </span>
      </div>
    </div>
  );
}
