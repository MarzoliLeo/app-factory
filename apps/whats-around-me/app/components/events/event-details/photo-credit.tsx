import type { EventImage } from "../../../models/event";
import { useMessages } from "../../../hooks/use-messages";
import { InfoTip } from "../../info-tip";

/**
 * An "i" on the photo that tells, when tapped, "Foto: Archivio Comune di Gatteo, CC BY-NC-SA 3.0": the licences of the
 * sources ask for the author and the licence, and this way they are always one tap away without filling the page.
 */
export function PhotoCredit({ image }: { image: EventImage }) {
  const t = useMessages();
  if (!image.credit && !image.licence) return null;
  return (
    // Above the rounded edge of the text, which covers the last 1.75rem of the photo.
    <div className="absolute right-3 bottom-10">
      <InfoTip label={t.aboutPhoto} onPhoto>
        {t.photoCredit}: {image.credit}
        {image.credit && image.licence && ", "}
        {image.licence &&
          (image.licenceUrl ? (
            <a href={image.licenceUrl} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2">
              {image.licence}
            </a>
          ) : (
            image.licence
          ))}
      </InfoTip>
    </div>
  );
}
