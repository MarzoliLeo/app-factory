import { useEffect, useRef, type Ref } from "react";

import type { ChosenPicture } from "../../hooks/use-chosen-pictures";

type Props = {
  pictures: ChosenPicture[];
  /** Opened by the form's own buttons. */
  chooser: Ref<HTMLInputElement>;
  label: string;
  onChoose: (files: File[]) => void;
};

/**
 * What a form with pictures sends, unseen: the new files in "picture", and in "pictureOrder" the whole list, with those
 * already sent (services/pictures/chosen-pictures.ts reads them).
 */
export function PictureInputs({ pictures, chooser, label, onChoose }: Props) {
  const toSend = useRef<HTMLInputElement>(null);
  useEffect(() => {
    const files = new DataTransfer();
    for (const { file } of pictures) if (file) files.items.add(file);
    if (toSend.current) toSend.current.files = files.files;
  }, [pictures]);

  return (
    <>
      <input
        ref={chooser}
        type="file"
        accept="image/*"
        multiple
        aria-label={label}
        onChange={({ target }) => {
          onChoose([...(target.files ?? [])]);
          // The same file can be chosen again after an error.
          target.value = "";
        }}
        className="sr-only"
        tabIndex={-1}
      />
      <input ref={toSend} type="file" name="picture" multiple hidden />
      {pictures.map(({ entry, url }) => (
        <input key={url} type="hidden" name="pictureOrder" value={entry} />
      ))}
    </>
  );
}
