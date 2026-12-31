import { useLayoutEffect } from "react";
import { Modal } from "@heroui/react";

import { reviewPhotoUrl, type ReviewPhoto } from "../../models/event-review";
import { photoInStrip, photoStrip, usePhotoStrip } from "../../hooks/use-photo-strip";
import { useMessages } from "../../hooks/use-messages";
import { StripArrow } from "../pictures/strip-arrow";
import { ReviewByline } from "./review-byline";

type Props = {
  photos: ReviewPhoto[];
  /** The one to start from; null when closed. */
  openAt: number | null;
  onClose: () => void;
};

/** The photos of the reviews, large, each with the review it comes from: swiped, or with the arrows. */
export function ReviewPhotoViewer({ photos, openAt, onClose }: Props) {
  const t = useMessages();
  return (
    <Modal.Backdrop isOpen={openAt !== null} onOpenChange={(open) => !open && onClose()}>
      <Modal.Container placement="center" className="p-0 sm:w-full sm:p-8">
        <Modal.Dialog aria-label={t.reviews.photos.title} className="h-full max-w-none gap-0 overflow-hidden rounded-none bg-background p-0 sm:my-auto sm:h-[min(44rem,calc(100dvh-4rem))] sm:max-w-5xl sm:rounded-3xl">
          {openAt !== null && <Viewer photos={photos} first={openAt} />}
          <Modal.CloseTrigger aria-label={t.close} className="top-[max(0.875rem,env(safe-area-inset-top))] right-3.5 size-10 bg-white/95 text-[#171412]" />
        </Modal.Dialog>
      </Modal.Container>
    </Modal.Backdrop>
  );
}

function Viewer({ photos, first }: { photos: ReviewPhoto[]; first: number }) {
  const t = useMessages();
  const { strip, current, go, onScroll } = usePhotoStrip(first);
  // Before the first paint: it opens on the photo that was tapped, without running through the others.
  useLayoutEffect(() => {
    strip.current?.scrollTo({ left: first * strip.current.clientWidth, behavior: "instant" });
  }, [strip, first]);
  const { review } = photos[Math.min(current, photos.length - 1)];

  function turn({ key }: React.KeyboardEvent) {
    if (key === "ArrowLeft") go(current - 1);
    if (key === "ArrowRight") go(current + 1);
  }

  return (
    <div onKeyDown={turn} className="flex size-full min-h-0 flex-col sm:flex-row">
      <div className="relative min-h-0 flex-1 bg-[#171412]">
        <div ref={strip} onScroll={onScroll} className={photoStrip}>
          {photos.map(({ photo }) => (
            <img key={photo.key} src={reviewPhotoUrl(photo)} alt="" width={photo.width} height={photo.height} loading="lazy" className={`h-full object-contain ${photoInStrip}`} />
          ))}
        </div>
        <StripArrow side="left" label={t.gallery.previous} hidden={current === 0} onPress={() => go(current - 1)} />
        <StripArrow side="right" label={t.gallery.next} hidden={current === photos.length - 1} onPress={() => go(current + 1)} />
        {photos.length > 1 && (
          <p aria-live="polite" className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-black/60 px-3 py-1.5 text-xs leading-none font-medium text-white tabular-nums">
            {t.gallery.position(current + 1, photos.length)}
          </p>
        )}
      </div>
      <div key={review.id} className="animate-fade-in grid max-h-[36dvh] shrink-0 content-start gap-3 overflow-y-auto p-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] sm:max-h-none sm:w-80 sm:pt-16">
        <ReviewByline review={review} />
        {review.text && <p className="leading-normal break-words whitespace-pre-line text-muted">{review.text}</p>}
      </div>
    </div>
  );
}
