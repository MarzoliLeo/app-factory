import { useEffect, useRef, useState } from "react";
import { Button, Spinner } from "@heroui/react";

import { useMessages } from "../../hooks/use-messages";
import { MAX_PICTURES, NEW_PICTURE, pictureUrl, type SubmissionPicture } from "../../models/event-submission";
import { CloseIcon, ImageIcon } from "../icons";
import { preparePicture } from "./prepare-picture";

/** A picture in the field: `file` is missing for those already sent, which stay on the server. */
interface Chosen {
  /** What "pictureOrder" says about it. */
  entry: string;
  url: string;
  file?: File;
}

type Props = {
  /** Those already sent, when editing. */
  sent: SubmissionPicture[];
  /** Those chosen before, from a draft. */
  kept: File[];
  onChange: () => void;
  error: string | null;
};

/**
 * Up to five photos, or the poster and some photos. The first is the cover: any other can take its place. Without any the
 * event shows an illustrative image, and the field says so before sending. The browser reduces each file (preparePicture)
 * and puts it in the hidden "picture" field; "pictureOrder" is the whole list, with those already sent.
 */
export function PicturesField({ sent, kept, error, onChange }: Props) {
  const t = useMessages().organiser.picture;
  const chooser = useRef<HTMLInputElement>(null);
  const toSend = useRef<HTMLInputElement>(null);
  const [pictures, setPictures] = useState<Chosen[]>(() => [...sent.map((picture) => ({ entry: picture.key, url: pictureUrl(picture) })), ...kept.map(newPicture)]);
  const [state, setState] = useState<"ready" | "preparing" | "unreadable">("ready");
  const preparing = state === "preparing";
  const [cover, ...others] = pictures;

  useEffect(() => {
    const files = new DataTransfer();
    for (const { file } of pictures) if (file) files.items.add(file);
    if (toSend.current) toSend.current.files = files.files;
  }, [pictures]);

  // After the files are in their field: only then the form is complete to read.
  const shown = useRef(pictures);
  useEffect(() => {
    if (shown.current === pictures) return;
    shown.current = pictures;
    onChange();
  }, [pictures]);

  async function add(files: File[]) {
    if (files.length === 0) return;
    setState("preparing");
    const ready = await Promise.allSettled(files.slice(0, MAX_PICTURES - pictures.length).map(preparePicture));
    const added = ready.flatMap((one) => (one.status === "fulfilled" ? [newPicture(one.value)] : []));
    setPictures((before) => [...before, ...added].slice(0, MAX_PICTURES));
    setState(added.length < ready.length ? "unreadable" : "ready");
    // The same file can be chosen again after an error.
    if (chooser.current) chooser.current.value = "";
  }

  const remove = (picture: Chosen) => setPictures((before) => before.filter((one) => one !== picture));
  const makeCover = (picture: Chosen) => setPictures((before) => [picture, ...before.filter((one) => one !== picture)]);
  const problem = state === "unreadable" ? t.unreadable : cover ? null : error;
  const open = () => chooser.current?.click();

  return (
    <div className="grid content-start gap-2" data-invalid={problem ? true : undefined}>
      <span className="text-sm font-medium">{t.label}</span>
      <input ref={chooser} type="file" accept="image/*" multiple aria-label={t.choose} onChange={(event) => add([...(event.target.files ?? [])])} className="sr-only" tabIndex={-1} />
      <input ref={toSend} type="file" name="picture" multiple hidden />
      {pictures.map(({ entry, url }) => (
        <input key={url} type="hidden" name="pictureOrder" value={entry} />
      ))}

      {cover ? (
        <>
          <Picture key={cover.url} removeLabel={t.remove(1)} onRemove={() => remove(cover)}>
            <img src={cover.url} alt="" className="max-h-[45dvh] w-full object-contain" />
            {others.length > 0 && <span className="absolute bottom-2.5 left-2.5 rounded-full bg-black/60 px-2.5 py-1 text-xs leading-none font-medium text-white">{t.cover}</span>}
          </Picture>
          <div className="grid grid-cols-4 gap-2">
            {others.map((picture, index) => (
              <Picture key={picture.url} removeLabel={t.remove(index + 2)} onRemove={() => remove(picture)} small>
                <button type="button" aria-label={t.makeCover(index + 2)} title={t.makeCover(index + 2)} onClick={() => makeCover(picture)} className="block size-full cursor-pointer">
                  <img src={picture.url} alt="" className="size-full object-cover" />
                </button>
              </Picture>
            ))}
            {pictures.length < MAX_PICTURES && (
              <button type="button" onClick={open} disabled={preparing} className="grid aspect-square cursor-pointer place-content-center justify-items-center gap-1 rounded-field border-2 border-dashed border-border-strong text-center text-xs font-semibold transition-colors hover:border-accent hover:bg-accent-soft">
                {preparing ? <Spinner size="sm" /> : <ImageIcon className="size-5 text-accent-soft-foreground" />}
                {t.add}
              </button>
            )}
          </div>
          <p className="text-sm text-muted">{others.length > 0 ? t.coverHint : t.moreHint(MAX_PICTURES)}</p>
        </>
      ) : (
        <>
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
          <p className="animate-fade-in text-sm text-muted">{t.withoutPicture}</p>
        </>
      )}
      {problem && (
        <p role="alert" className="text-xs text-danger">
          {problem}
        </p>
      )}
    </div>
  );
}

/** Its preview lives in the browser's memory until the page is left. */
const newPicture = (file: File): Chosen => ({ entry: NEW_PICTURE, url: URL.createObjectURL(file), file });

/** A picture with its button to take it away. */
function Picture({ small, removeLabel, onRemove, children }: { small?: boolean; removeLabel: string; onRemove: () => void; children: React.ReactNode }) {
  return (
    <div className={`animate-fade-in relative overflow-hidden bg-default ${small ? "aspect-square rounded-field" : "rounded-card"}`}>
      {children}
      <Button isIconOnly variant="ghost" aria-label={removeLabel} onPress={onRemove} className={`absolute bg-white/95 text-[#171412] hover:bg-white ${small ? "top-1 right-1 size-7 min-w-7" : "top-2.5 right-2.5 size-10 min-w-10"}`}>
        <CloseIcon className={small ? "size-3.5" : "size-5"} />
      </Button>
    </div>
  );
}
