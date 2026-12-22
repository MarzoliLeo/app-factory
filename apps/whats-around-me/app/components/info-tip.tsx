import { Button, Popover } from "@heroui/react";

import { InfoIcon } from "./icons";

type Props = {
  /** What the button says to screen readers, e.g. "What does this mean?". */
  label: string;
  /** Drawn over a picture: a dark circle in a finger-sized button. */
  onPhoto?: boolean;
  children: React.ReactNode;
};

/** A small "i" next to a heading or on a picture: tap it to read a short explanation in a HeroUI Popover; tap anywhere else to close it. */
export function InfoTip({ label, onPhoto = false, children }: Props) {
  return (
    <Popover>
      <Button
        isIconOnly
        size="sm"
        variant="ghost"
        aria-label={label}
        className={onPhoto ? "size-11 min-w-11 bg-transparent hover:bg-transparent" : "-my-1 size-7 min-w-7 text-muted"}
      >
        {onPhoto ? (
          <span className="grid size-7 place-items-center rounded-full bg-black/55 text-white backdrop-blur-sm">
            <InfoIcon className="size-4" />
          </span>
        ) : (
          <InfoIcon className="size-4" />
        )}
      </Button>
      <Popover.Content className="max-w-72">
        <Popover.Dialog className="text-sm leading-snug font-normal text-foreground">{children}</Popover.Dialog>
      </Popover.Content>
    </Popover>
  );
}
