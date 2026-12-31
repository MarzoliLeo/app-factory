import { Button } from "@heroui/react";

import { CloseIcon } from "../icons";

type Props = { small?: boolean; removeLabel: string; onRemove: () => void; children: React.ReactNode };

/** A picture chosen in a form, with its button to take it away. */
export function ChosenPictureFrame({ small, removeLabel, onRemove, children }: Props) {
  return (
    <div className={`animate-fade-in relative overflow-hidden bg-default ${small ? "aspect-square rounded-field" : "rounded-card"}`}>
      {children}
      <Button isIconOnly variant="ghost" aria-label={removeLabel} onPress={onRemove} className={`absolute bg-white/95 text-[#171412] hover:bg-white ${small ? "top-1 right-1 size-7 min-w-7" : "top-2.5 right-2.5 size-10 min-w-10"}`}>
        <CloseIcon className={small ? "size-3.5" : "size-5"} />
      </Button>
    </div>
  );
}
