import { useEffect, useRef, useState } from "react";
import { Button, Spinner } from "@heroui/react";

import { useMessages } from "../../hooks/use-messages";
import { ImageIcon } from "../icons";
import { preparePicture } from "./prepare-picture";

type Props = {
  /** A poster is shown whole and is required; a photo is cut like on the cards. */
  poster: boolean;
  /** The picture already sent, when editing. */
  sentUrl: string | null;
  error: string | null;
};

/**
 * Choose a picture, see it, change it. The chosen file is reduced by the browser (preparePicture) and put in the hidden
 * "picture" field, which is what the form sends; "keepPicture" says that the one already sent stays.
 */
export function PictureField({ poster, sentUrl, error }: Props) {
  const t = useMessages().organiser.picture;
  const chooser = useRef<HTMLInputElement>(null);
  const toSend = useRef<HTMLInputElement>(null);
  const [preview, setPreview] = useState(sentUrl);
  const [state, setState] = useState<"ready" | "preparing" | "unreadable">("ready");
  // The preview of a chosen file lives in the browser's memory until it is let go.
  useEffect(() => () => void (preview?.startsWith("blob:") && URL.revokeObjectURL(preview)), [preview]);

  function show(file: File | null) {
    const files = new DataTransfer();
    if (file) files.items.add(file);
    if (toSend.current) toSend.current.files = files.files;
    setPreview(file && URL.createObjectURL(file));
  }

  async function choose(file: File | undefined) {
    if (!file) return;
    setState("preparing");
    try {
      show(await preparePicture(file));
      setState("ready");
    } catch {
      setState("unreadable");
    }
    // The same file can be chosen again after an error.
    if (chooser.current) chooser.current.value = "";
  }

  const problem = state === "unreadable" ? t.unreadable : preview ? null : error;
  const open = () => chooser.current?.click();

  return (
    <div className="grid content-start gap-2" data-invalid={problem ? true : undefined}>
      <span className="text-sm font-medium">{poster ? t.poster : t.photo}</span>
      <input ref={chooser} type="file" accept="image/*" aria-label={poster ? t.choosePoster : t.choosePhoto} onChange={(event) => choose(event.target.files?.[0])} className="sr-only" tabIndex={-1} />
      <input ref={toSend} type="file" name="picture" hidden />
      {preview !== null && preview === sentUrl && <input type="hidden" name="keepPicture" value="1" />}

      {preview ? (
        <div className="animate-fade-in relative overflow-hidden rounded-card bg-default">
          <img src={preview} alt="" className={poster ? "max-h-[70dvh] w-full object-contain" : "aspect-[5/3] w-full object-cover"} />
          <div className="absolute inset-x-0 bottom-0 flex justify-end gap-2 p-3">
            {!poster && (
              <Button size="sm" variant="secondary" onPress={() => show(null)} className="bg-white/95 text-[#171412]">
                {t.remove}
              </Button>
            )}
            <Button size="sm" variant="secondary" onPress={open} isPending={state === "preparing"} className="bg-white/95 text-[#171412]">
              {state === "preparing" ? t.preparing : t.change}
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={open}
          disabled={state === "preparing"}
          className={`grid w-full cursor-pointer place-content-center justify-items-center gap-1.5 rounded-card border-2 border-dashed px-4 text-center transition-colors hover:border-accent hover:bg-accent-soft ${problem ? "border-danger" : "border-border-strong"} ${poster ? "h-52 md:h-auto md:aspect-[3/4]" : "h-36 md:aspect-[5/3] md:h-auto"}`}
        >
          {state === "preparing" ? <Spinner size="sm" /> : <ImageIcon className="size-7 text-accent-soft-foreground" />}
          <span className="font-semibold">{state === "preparing" ? t.preparing : poster ? t.choosePoster : t.choosePhoto}</span>
          <span className="text-sm text-muted">{t.hint}</span>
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
