import { reviewPhotoUrl, type ReviewPhoto } from "../../models/event-review";
import { useMessages } from "../../hooks/use-messages";

type Props = {
  photos: ReviewPhoto[];
  onOpen: (photo: ReviewPhoto) => void;
  /** Of each one. */
  className: string;
};

/** Small photos in a row, scrolled sideways when they do not fit; each opens large. */
export function ReviewPhotoButtons({ photos, onOpen, className }: Props) {
  const t = useMessages().reviews.photos;
  return (
    <div className="-mx-4 flex gap-2 overflow-x-auto overscroll-x-contain px-4 py-1 -my-1 [scrollbar-width:none] sm:-mx-6 sm:px-6">
      {photos.map((one, index) => (
        <button
          key={one.photo.key}
          type="button"
          aria-label={t.open(index + 1)}
          aria-haspopup="dialog"
          onClick={() => onOpen(one)}
          className={`photo-button shrink-0 cursor-zoom-in overflow-hidden rounded-field bg-default focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus ${className}`}
        >
          <img src={reviewPhotoUrl(one.photo)} alt="" width={one.photo.width} height={one.photo.height} loading="lazy" className="size-full object-cover" />
        </button>
      ))}
    </div>
  );
}
