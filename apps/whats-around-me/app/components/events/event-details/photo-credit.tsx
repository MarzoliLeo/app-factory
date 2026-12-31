import { useState } from "react";

import { useMessages } from "../../../hooks/use-messages";
import { InfoIcon } from "../../icons";

/**
 * Whose photo it is, as the source writes it: an "i" on the picture, because the licences ask for the name. Tapped, its
 * dark circle stretches to the left, over the picture, with the name inside; tapped again, or elsewhere, it closes.
 */
export function PhotoCredit({ credit, className }: { credit: string; className: string }) {
  const t = useMessages();
  const [open, setOpen] = useState(false);
  return (
    <button
      type="button"
      aria-expanded={open}
      aria-label={open ? t.photoBy(credit) : t.photoCredit}
      data-open={open}
      onClick={() => setOpen(!open)}
      onBlur={() => setOpen(false)}
      className={`photo-credit absolute z-10 flex min-h-9 max-w-[calc(100%-1.75rem)] cursor-pointer items-end text-left text-sm leading-snug text-white focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white ${className}`}
    >
      <span className="photo-credit-name min-w-0 self-center py-2 pl-4 break-words">{t.photoBy(credit)}</span>
      <span className="grid size-9 shrink-0 place-items-center">
        <InfoIcon className="size-4.5" />
      </span>
    </button>
  );
}
