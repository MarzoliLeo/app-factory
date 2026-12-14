import type { EventImage } from "../../../models/event";
import { useMessages } from "../../../hooks/use-messages";

type Props = {
  image: EventImage;
  /** "figcaption" under the large picture of an open card; "p" in the map panel, where the credit is not next to it. */
  as?: "figcaption" | "p";
};

/** "Foto: Archivio Comune di Gatteo · CC BY-NC-SA 3.0": the licences of the sources ask for the author and the licence. */
export function PhotoCredit({ image, as: Tag = "figcaption" }: Props) {
  const t = useMessages();
  if (!image.credit && !image.licence) return null;
  return (
    <Tag className="text-[0.7rem] leading-snug text-ink-muted">
      {t.photoCredit}: {image.credit}
      {image.credit && image.licence && " · "}
      {image.licence &&
        (image.licenceUrl ? (
          <a href={image.licenceUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
            {image.licence}
          </a>
        ) : (
          image.licence
        ))}
    </Tag>
  );
}
