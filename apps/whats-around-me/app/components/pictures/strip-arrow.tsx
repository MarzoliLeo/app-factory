import { Button } from "@heroui/react";

import { ArrowLeftIcon, ArrowRightIcon } from "../icons";

type Props = { side: "left" | "right"; label: string; hidden: boolean; onPress: () => void };

/** To the photo before or after, where there is a mouse: a finger swipes. */
export function StripArrow({ side, label, hidden, onPress }: Props) {
  if (hidden) return null;
  return (
    <Button
      isIconOnly
      variant="ghost"
      aria-label={label}
      onPress={onPress}
      className={`absolute top-1/2 hidden size-11 min-w-11 -translate-y-1/2 bg-white/95 text-[#171412] hover:bg-white [@media(hover:hover)]:inline-flex ${side === "left" ? "left-3.5" : "right-3.5"}`}
    >
      {side === "left" ? <ArrowLeftIcon className="size-5" /> : <ArrowRightIcon className="size-5" />}
    </Button>
  );
}
