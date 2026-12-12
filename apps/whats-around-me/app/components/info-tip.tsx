import { useEffect, useId, useRef, useState } from "react";

import { InfoIcon } from "./icons";

type Props = {
  /** What the button says to screen readers, e.g. "What does this mean?". */
  label: string;
  children: React.ReactNode;
};

/**
 * A small "i" next to a heading: tap it to read a short explanation, tap anywhere else to close it.
 * The explanation opens under the nearest positioned parent: give the heading "relative".
 */
export function InfoTip({ label, children }: Props) {
  const [open, setOpen] = useState(false);
  const id = useId();
  const root = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;
    const closeOutside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false);
    };
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  return (
    <span ref={root} className="inline-flex align-middle">
      <button
        type="button"
        aria-label={label}
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((isOpen) => !isOpen)}
        className={`-my-1 grid size-7 place-items-center rounded-full transition-colors ${
          open ? "text-accent-ink" : "text-ink-muted hover:text-accent-ink"
        }`}
      >
        <InfoIcon className="size-4" />
      </button>
      {open && (
        <span
          id={id}
          role="note"
          className="date-panel absolute inset-x-0 top-full z-10 mt-1 max-w-sm rounded-control border border-line-strong bg-surface p-3 text-sm leading-snug font-normal text-ink shadow-sm"
        >
          {children}
        </span>
      )}
    </span>
  );
}
