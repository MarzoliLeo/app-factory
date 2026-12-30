import { Button, Popover } from "@heroui/react";

import { useMessages } from "../../../hooks/use-messages";
import { InfoIcon } from "../../icons";

/** Whose photo it is, as the source writes it: an "i" on the picture, because the licences ask for the name. */
export function PhotoCredit({ credit, className }: { credit: string; className: string }) {
  const t = useMessages();
  return (
    <Popover>
      <Button isIconOnly variant="ghost" aria-label={t.photoCredit} className={`absolute z-10 size-9 min-w-9 bg-black/55 text-white hover:bg-black/70 ${className}`}>
        <InfoIcon className="size-4.5" />
      </Button>
      <Popover.Content placement="top end" className="max-w-72">
        <Popover.Dialog className="text-sm leading-snug break-words">{t.photoBy(credit)}</Popover.Dialog>
      </Popover.Content>
    </Popover>
  );
}
