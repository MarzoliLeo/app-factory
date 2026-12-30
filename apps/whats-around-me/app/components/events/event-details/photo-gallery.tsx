import { useRef, useState } from "react";
import { Button } from "@heroui/react";

import type { EventImage } from "../../../models/event";
import { useMessages } from "../../../hooks/use-messages";
import { ArrowLeftIcon, ArrowRightIcon } from "../../icons";
import { WholePhoto } from "./whole-photo";

type Props = {
  /** Two or more. */
  photos: EventImage[];
  className: string;
};

/**
 * The photos of an event side by side, each one whole: swiped on a phone, with arrows where there is a mouse. The dots
 * say how many there are and which one is on screen. The frame keeps the shape of the first, so the page never jumps.
 */
export function PhotoGallery({ photos, className }: Props) {
  const t = useMessages().gallery;
  const strip = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(0);
  const go = (index: number) => strip.current?.scrollTo({ left: index * strip.current.clientWidth });
  const [first] = photos;

  return (
    <div role="group" aria-label={t.label(photos.length)} className={`group relative ${className}`}>
      <div
        ref={strip}
        onScroll={({ currentTarget }) => setCurrent(Math.round(currentTarget.scrollLeft / currentTarget.clientWidth))}
        className="flex size-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain scroll-smooth [scrollbar-width:none] motion-reduce:scroll-auto"
      >
        {photos.map((photo) => (
          <div key={photo.url} className="w-full shrink-0 snap-center snap-always">
            <WholePhoto image={{ ...photo, width: first.width, height: first.height }} className="h-full" />
          </div>
        ))}
      </div>
      <Arrow side="left" label={t.previous} hidden={current === 0} onPress={() => go(current - 1)} />
      <Arrow side="right" label={t.next} hidden={current === photos.length - 1} onPress={() => go(current + 1)} />
      <p className="pointer-events-none absolute inset-x-0 bottom-3 flex justify-center">
        <span className="flex gap-1.5 rounded-full bg-black/55 px-2.5 py-2">
          {photos.map((photo, index) => (
            <span key={photo.url} className={`h-1.5 rounded-full bg-white transition-all duration-300 ${index === current ? "w-4" : "w-1.5 opacity-55"}`} />
          ))}
        </span>
        <span className="sr-only" aria-live="polite">
          {t.position(current + 1, photos.length)}
        </span>
      </p>
    </div>
  );
}

function Arrow({ side, label, hidden, onPress }: { side: "left" | "right"; label: string; hidden: boolean; onPress: () => void }) {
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
