import { useRef, type RefObject } from "react";

/** Under this the mouse only trembled during a click. */
const DRAG_FROM_PX = 6;
/** How far a photo is dragged before it gives way to the next. */
const TURN_FROM_PX = 40;
/** The time the strip takes to reach the photo: only then it can snap again without jumping. */
const SETTLE_MS = 600;

/** Lets the mouse drag a strip of photos as a finger does. The click that ends a drag opens nothing. */
export function useMouseDrag(strip: RefObject<HTMLDivElement | null>, go: (index: number) => void) {
  const from = useRef<{ x: number; left: number } | null>(null);
  const dragged = useRef(false);
  const settling = useRef<ReturnType<typeof setTimeout>>(undefined);

  function onPointerDown({ pointerType, button, clientX }: React.PointerEvent) {
    dragged.current = false;
    if (pointerType === "mouse" && button === 0 && strip.current) from.current = { x: clientX, left: strip.current.scrollLeft };
  }

  function onPointerMove({ clientX, pointerId }: React.PointerEvent) {
    const element = strip.current;
    if (!from.current || !element) return;
    const moved = clientX - from.current.x;
    if (!dragged.current) {
      if (Math.abs(moved) < DRAG_FROM_PX) return;
      dragged.current = true;
      clearTimeout(settling.current);
      element.setPointerCapture(pointerId);
      element.style.scrollSnapType = "none";
    }
    element.scrollTo({ left: from.current.left - moved, behavior: "instant" });
  }

  function onPointerEnd({ clientX }: React.PointerEvent) {
    const start = from.current;
    const element = strip.current;
    from.current = null;
    if (!start || !element || !dragged.current) return;
    const moved = clientX - start.x;
    const photo = Math.round(start.left / element.clientWidth);
    go(Math.abs(moved) < TURN_FROM_PX ? photo : photo - Math.sign(moved));
    settling.current = setTimeout(() => (element.style.scrollSnapType = ""), SETTLE_MS);
  }

  function onClickCapture(event: React.MouseEvent) {
    // A click from the keyboard has no pointer before it, and "detail" is 0.
    if (dragged.current && event.detail > 0) {
      event.preventDefault();
      event.stopPropagation();
    }
    dragged.current = false;
  }

  return { onPointerDown, onPointerMove, onPointerUp: onPointerEnd, onPointerCancel: onPointerEnd, onClickCapture };
}
