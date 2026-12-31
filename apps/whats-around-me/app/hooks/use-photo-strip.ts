import { useRef, useState } from "react";

/** Photos side by side in a strip that is swiped: which one is on screen, and how to go to another. */
export function usePhotoStrip(first = 0) {
  const strip = useRef<HTMLDivElement>(null);
  const [current, setCurrent] = useState(first);
  return {
    strip,
    current,
    go: (index: number) => strip.current?.scrollTo({ left: index * strip.current.clientWidth }),
    onScroll: ({ currentTarget }: React.UIEvent<HTMLElement>) => setCurrent(Math.round(currentTarget.scrollLeft / currentTarget.clientWidth)),
  };
}

export const photoStrip = "flex size-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain scroll-smooth [scrollbar-width:none] motion-reduce:scroll-auto";
export const photoInStrip = "w-full shrink-0 snap-center snap-always";
