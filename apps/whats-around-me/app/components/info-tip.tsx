import { Button, Popover } from "@heroui/react";

import { InfoIcon } from "./icons";

type Props = {
  /** What the button says to screen readers, e.g. "What does this mean?". */
  label: string;
  children: React.ReactNode;
};

/** A small "i" next to a heading: tap it to read a short explanation in a HeroUI Popover; tap anywhere else to close it. */
export function InfoTip({ label, children }: Props) {
  return (
    <Popover>
      <Button
        isIconOnly
        size="sm"
        variant="ghost"
        aria-label={label}
        className="-my-1 size-7 min-w-7 text-muted"
      >
        <InfoIcon className="size-4" />
      </Button>
      <Popover.Content className="max-w-72">
        <Popover.Dialog className="text-sm leading-snug font-normal text-foreground">{children}</Popover.Dialog>
      </Popover.Content>
    </Popover>
  );
}
