import { useLayoutEffect, useRef, useState } from "react";

import { useMessages } from "../../../hooks/use-messages";

/** Lines shown before "Mostra altro". */
const COLLAPSED_LINES = 4;

/**
 * An event's description: the first lines, then "Mostra altro" opens the rest with a short slide, and "Mostra meno"
 * closes it again. A text that fits has no button. Its paragraphs stay apart, as the source wrote them.
 */
export function ExpandableText({ text }: { text: string }) {
  const t = useMessages();
  const paragraph = useRef<HTMLParagraphElement>(null);
  const [open, setOpen] = useState(false);
  const [fullHeight, setFullHeight] = useState<number | null>(null);

  // Measured in the browser: how tall the whole text is at this width, to know if it overflows and how far to open.
  useLayoutEffect(() => {
    const element = paragraph.current;
    if (!element) return;
    const measure = () => setFullHeight(element.scrollHeight);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, [text]);

  const collapsed = `${COLLAPSED_LINES * 1.5}rem`;
  const lineHeight = paragraph.current ? Number.parseFloat(getComputedStyle(paragraph.current).lineHeight) : 24;
  const overflows = fullHeight !== null && fullHeight > COLLAPSED_LINES * lineHeight + 2;

  return (
    <div className="grid justify-items-start gap-1">
      <p
        ref={paragraph}
        className={`overflow-hidden leading-normal whitespace-pre-line text-muted transition-[max-height] duration-300 ease-out motion-reduce:transition-none ${overflows && !open ? "fade-bottom" : ""}`}
        style={{ maxHeight: open && fullHeight ? `${fullHeight}px` : collapsed }}
      >
        {text}
      </p>
      {overflows && (
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          className="cursor-pointer text-sm font-semibold text-foreground underline underline-offset-3"
        >
          {open ? t.showLess : t.showMore}
        </button>
      )}
    </div>
  );
}
