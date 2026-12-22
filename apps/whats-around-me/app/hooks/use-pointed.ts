import { useRef, useState } from "react";

/** The mark pointed at, and where it is in its container: from the left in %, from the top in pixels. */
export interface Pointed {
  id: string;
  left: number;
  top: number;
}

/**
 * Which mark of a chart is pointed at: under the mouse, reached with the keyboard, or tapped. Shown at once, unlike the
 * browser's own title. `container` goes on the element around the marks, `markProps` on each mark (a button).
 */
export function usePointed(onPress?: (id: string) => void) {
  const container = useRef<HTMLDivElement>(null);
  const [pointed, setPointed] = useState<Pointed | null>(null);

  function point(id: string, mark: Element) {
    const around = container.current!.getBoundingClientRect();
    const box = mark.getBoundingClientRect();
    setPointed({ id, left: ((box.left + box.width / 2 - around.left) / around.width) * 100, top: box.top - around.top });
  }

  const markProps = (id: string) => ({
    onPointerEnter: (event: React.PointerEvent) => event.pointerType === "mouse" && point(id, event.currentTarget),
    onFocus: (event: React.FocusEvent) => event.currentTarget.matches(":focus-visible") && point(id, event.currentTarget),
    onBlur: () => setPointed(null),
    // A finger first shows what the mark says; pressing the mark already shown goes further.
    onClick: (event: React.MouseEvent) => (pointed?.id === id ? onPress?.(id) : point(id, event.currentTarget)),
  });
  // Only a mouse leaves: a finger lifted from the mark leaves its answer on screen.
  const leave = (event: React.PointerEvent) => event.pointerType === "mouse" && setPointed(null);
  return { pointed, container, markProps, leave };
}
