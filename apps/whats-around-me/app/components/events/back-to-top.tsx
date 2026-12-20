import { useEffect, useState } from "react";
import { Button } from "@heroui/react";

import { useMessages } from "../../hooks/use-messages";
import { ArrowUpIcon } from "../icons";

/** About two rows of cards: before that the search bar is still in sight. */
const SHOWN_AFTER_PX = 700;

/**
 * A round arrow in the lower right corner that brings the list back to the top, where the search and the dates are.
 * It appears only after scrolling down; on a phone it stays above the tabs.
 */
export function BackToTop() {
  const t = useMessages();
  const [shown, setShown] = useState(false);

  useEffect(() => {
    const update = () => setShown(window.scrollY > SHOWN_AFTER_PX);
    update();
    window.addEventListener("scroll", update, { passive: true });
    return () => window.removeEventListener("scroll", update);
  }, []);

  function goUp() {
    const smooth = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: smooth ? "smooth" : "auto" });
  }

  return (
    // Hidden, it is also out of reach of the keyboard and of screen readers (inert).
    <div
      inert={!shown}
      data-shown={shown}
      className="back-to-top fixed right-4 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-20 md:right-8 md:bottom-8"
    >
      <Button isIconOnly onPress={goUp} aria-label={t.backToTop} className="size-12 min-w-12 rounded-full shadow-overlay">
        <ArrowUpIcon className="size-5" />
      </Button>
    </div>
  );
}
