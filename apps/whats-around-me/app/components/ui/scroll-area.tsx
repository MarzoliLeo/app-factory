import { useEffect, useRef, useState, type ReactNode } from "react";
import { Button } from "@heroui/react";

import { useMessages } from "../../hooks/use-messages";
import { ChevronDownIcon } from "../icons";

/**
 * A part that scrolls without a scrollbar, and says so: while something is hidden below, the text fades out under an
 * arrow, which also scrolls. When everything is in sight there is neither. The content ends with a padding of 2rem
 * (pb-8): having only that left to scroll is not "more to see".
 */
export function ScrollArea({ children }: { children: ReactNode }) {
  const t = useMessages();
  const area = useRef<HTMLDivElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const [more, setMore] = useState(false);

  useEffect(() => {
    if (!end.current) return;
    const observer = new IntersectionObserver(([entry]) => setMore(!entry.isIntersecting), { root: area.current });
    observer.observe(end.current);
    return () => observer.disconnect();
  }, []);

  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div ref={area} className="flex min-h-0 flex-1 flex-col overflow-y-auto overscroll-contain [scrollbar-width:none]">
        {children}
        <div ref={end} aria-hidden className="pointer-events-none -mt-8 h-8 shrink-0" />
      </div>
      <div
        inert={!more}
        className={`pointer-events-none absolute inset-x-0 bottom-0 flex h-20 items-end justify-center bg-linear-to-t from-background from-20% to-transparent pb-1 transition-opacity duration-300 ${more ? "" : "opacity-0"}`}
      >
        <Button
          isIconOnly
          variant="ghost"
          aria-label={t.scrollDown}
          onPress={() => area.current?.scrollBy({ top: area.current.clientHeight * 0.7, behavior: "smooth" })}
          className="scroll-hint pointer-events-auto size-9 min-w-9 border border-border bg-background text-accent-soft-foreground shadow-md hover:bg-accent-soft"
        >
          <ChevronDownIcon className="size-5" />
        </Button>
      </div>
    </div>
  );
}
