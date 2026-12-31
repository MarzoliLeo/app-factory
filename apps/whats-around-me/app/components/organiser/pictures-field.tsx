import { useEffect, useRef } from "react";
import { Spinner } from "@heroui/react";

import { newPicture, useChosenPictures } from "../../hooks/use-chosen-pictures";
import { useMessages } from "../../hooks/use-messages";
import { MAX_PICTURES, pictureUrl } from "../../models/event-submission";
import type { StoredPicture } from "../../models/stored-picture";
import { ImageIcon } from "../icons";
import { InfoTip } from "../info-tip";
import { ChosenPictureFrame } from "../pictures/chosen-picture-frame";
import { PictureInputs } from "../pictures/picture-inputs";

type Props = {
  /** Those already sent, when editing. */
  sent: StoredPicture[];
  /** Those chosen before, from a draft. */
  kept: File[];
  onChange: () => void;
  error: string | null;
};

/**
 * Up to five photos, or the poster and some photos. The first is the cover: any other can take its place. Without any the
 * event shows an abstract image, and the "i" beside the label says so. The browser reduces each file (useChosenPictures).
 */
export function PicturesField({ sent, kept, error, onChange }: Props) {
  const t = useMessages().organiser.picture;
  const chooser = useRef<HTMLInputElement>(null);
  const { pictures, preparing, unreadable, add, remove, putFirst } = useChosenPictures(() => [...sent.map((picture) => ({ entry: picture.key, url: pictureUrl(picture) })), ...kept.map(newPicture)], MAX_PICTURES);
  const [cover, ...others] = pictures;

  // After the files are in their field: only then the form is complete to read.
  const shown = useRef(pictures);
  useEffect(() => {
    if (shown.current === pictures) return;
    shown.current = pictures;
    onChange();
  }, [pictures]);

  const problem = unreadable ? t.unreadable : cover ? null : error;
  const open = () => chooser.current?.click();

  return (
    <div className="grid content-start gap-2" data-invalid={problem ? true : undefined}>
      <span className="flex items-center gap-1 text-sm font-medium">
        {t.label}
        {!cover && <InfoTip label={t.withoutPictureLabel}>{t.withoutPicture}</InfoTip>}
      </span>
      <PictureInputs pictures={pictures} chooser={chooser} label={t.choose} onChoose={add} />

      {cover ? (
        <>
          <ChosenPictureFrame key={cover.url} removeLabel={t.remove(1)} onRemove={() => remove(cover)}>
            <img src={cover.url} alt="" className="max-h-[45dvh] w-full object-contain" />
            {others.length > 0 && <span className="absolute bottom-2.5 left-2.5 rounded-full bg-black/60 px-2.5 py-1 text-xs leading-none font-medium text-white">{t.cover}</span>}
          </ChosenPictureFrame>
          <div className="grid grid-cols-4 gap-2">
            {others.map((picture, index) => (
              <ChosenPictureFrame key={picture.url} removeLabel={t.remove(index + 2)} onRemove={() => remove(picture)} small>
                <button type="button" aria-label={t.makeCover(index + 2)} title={t.makeCover(index + 2)} onClick={() => putFirst(picture)} className="block size-full cursor-pointer">
                  <img src={picture.url} alt="" className="size-full object-cover" />
                </button>
              </ChosenPictureFrame>
            ))}
            {pictures.length < MAX_PICTURES && (
              <button type="button" onClick={open} disabled={preparing} className="grid aspect-square cursor-pointer place-content-center justify-items-center gap-1 rounded-field border-2 border-dashed border-border-strong text-center text-xs font-semibold transition-colors hover:border-accent hover:bg-accent-soft">
                {preparing ? <Spinner size="sm" /> : <ImageIcon className="size-5 text-accent-soft-foreground" />}
                {t.add}
              </button>
            )}
          </div>
          {others.length > 0 && <p className="text-sm text-muted">{t.coverHint}</p>}
        </>
      ) : (
          <button
            type="button"
            onClick={open}
            disabled={preparing}
            className={`grid w-full cursor-pointer place-content-center justify-items-center gap-1.5 rounded-card border-2 border-dashed px-4 text-center transition-colors hover:border-accent hover:bg-accent-soft ${problem ? "border-danger" : "border-border-strong"} h-52 md:h-64`}
          >
            {preparing ? <Spinner size="sm" /> : <ImageIcon className="size-7 text-accent-soft-foreground" />}
            <span className="font-semibold">{preparing ? t.preparing : t.choose}</span>
            <span className="text-sm text-muted">{t.hint(MAX_PICTURES)}</span>
          </button>
      )}
      {problem && (
        <p role="alert" className="text-xs text-danger">
          {problem}
        </p>
      )}
    </div>
  );
}
