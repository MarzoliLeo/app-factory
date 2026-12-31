import { useRef } from "react";
import { Spinner } from "@heroui/react";

import { MAX_REVIEW_PHOTOS, reviewPhotoUrl } from "../../models/event-review";
import type { StoredPicture } from "../../models/stored-picture";
import { useChosenPictures } from "../../hooks/use-chosen-pictures";
import { useMessages } from "../../hooks/use-messages";
import { ImageIcon } from "../icons";
import { ChosenPictureFrame } from "../pictures/chosen-picture-frame";
import { PictureInputs } from "../pictures/picture-inputs";

/** The photos of a review: four places in a row, the next free one adds. `sent`: those already there, when changing it. */
export function ReviewPhotosField({ sent, error }: { sent: StoredPicture[]; error: string | null }) {
  const t = useMessages().reviews;
  const chooser = useRef<HTMLInputElement>(null);
  const { pictures, preparing, unreadable, add, remove } = useChosenPictures(() => sent.map((photo) => ({ entry: photo.key, url: reviewPhotoUrl(photo) })), MAX_REVIEW_PHOTOS);
  const problem = unreadable ? t.errors.photos : error;
  return (
    <div className="grid gap-2">
      <PictureInputs pictures={pictures} chooser={chooser} label={t.photos.choose} onChoose={add} />
      <div className="grid grid-cols-4 gap-2">
        {pictures.map((picture, index) => (
          <ChosenPictureFrame key={picture.url} removeLabel={t.photos.remove(index + 1)} onRemove={() => remove(picture)} small>
            <img src={picture.url} alt="" className="size-full object-cover" />
          </ChosenPictureFrame>
        ))}
        {pictures.length < MAX_REVIEW_PHOTOS && (
          <button
            type="button"
            onClick={() => chooser.current?.click()}
            disabled={preparing}
            className={`flex cursor-pointer items-center justify-center gap-2 rounded-field border-2 border-dashed border-border-strong text-sm font-semibold transition-colors hover:border-accent hover:bg-accent-soft ${pictures.length === 0 ? "col-span-4 h-14" : "aspect-square flex-col gap-1 text-xs"}`}
          >
            {preparing ? <Spinner size="sm" /> : <ImageIcon className="size-5 text-accent-soft-foreground" />}
            {pictures.length === 0 ? t.photos.choose : t.photos.more}
          </button>
        )}
      </div>
      {problem ? (
        <p role="alert" className="text-xs text-danger">
          {problem}
        </p>
      ) : (
        pictures.length > 0 && <p className="animate-fade-in text-xs text-muted">{t.photos.rights}</p>
      )}
    </div>
  );
}
