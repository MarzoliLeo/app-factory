import { useState } from "react";
import { Modal } from "@heroui/react";

import { useMessages } from "../../../hooks/use-messages";
import type { EventImage } from "../../../models/event";
import { EventPhoto } from "../event-card/event-photo";

/** A real photo: it fills its frame like every other picture, and a tap shows it whole, with nothing cut off. */
export function WholePhoto({ image, className }: { image: EventImage; className: string }) {
  const t = useMessages();
  const [isOpen, setIsOpen] = useState(false);
  return (
    <div className={`relative ${className}`}>
      <EventPhoto image={image} className="size-full" />
      <button type="button" aria-label={t.wholePhoto} aria-haspopup="dialog" onClick={() => setIsOpen(true)} className="absolute inset-0 cursor-zoom-in focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-white" />
      <Modal.Backdrop isOpen={isOpen} onOpenChange={setIsOpen}>
        <Modal.Container placement="center" className="p-4">
          <Modal.Dialog aria-label={t.wholePhoto} className="w-auto max-w-full overflow-hidden rounded-card bg-transparent p-0">
            <img src={image.url} alt="" width={image.width ?? undefined} height={image.height ?? undefined} className="h-auto max-h-[calc(100dvh-2rem)] w-auto max-w-full object-contain" />
            <Modal.CloseTrigger aria-label={t.close} className="bg-white/95 text-[#171412]" />
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </div>
  );
}
