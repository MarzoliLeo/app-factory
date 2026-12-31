import { useEffect, useState } from "react";

const EACH_PHOTO_MS = 4000;

/**
 * Turns the photos of a strip by itself, again from the first after the last, so that it is clear there are more. It
 * stops for good as soon as somebody uses the strip, and never starts for who asks for less motion.
 */
export function useAutoTurn({ count, current, go }: { count: number; current: number; go: (index: number) => void }) {
  const [isOn, setIsOn] = useState(true);
  useEffect(() => {
    if (!isOn || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const next = setTimeout(() => go((current + 1) % count), EACH_PHOTO_MS);
    return () => clearTimeout(next);
    // "go" only moves the strip: a new one at each render must not start the wait again.
  }, [isOn, current, count]);
  return { isOn, stop: () => setIsOn(false) };
}
