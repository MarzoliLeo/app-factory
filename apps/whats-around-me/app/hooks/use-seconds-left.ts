import { useEffect, useState } from "react";

/**
 * Counts `seconds` down to zero, then calls `onEnd`. Measured against the clock, so it is still right after the phone
 * has slept; from the moment it starts, so a wrong clock changes nothing.
 */
export function useSecondsLeft(seconds: number, onEnd: () => void): number {
  const [end] = useState(() => Date.now() + seconds * 1000);
  const [left, setLeft] = useState(seconds);
  const over = left === 0;
  useEffect(() => {
    if (over) return onEnd();
    const timer = setInterval(() => setLeft(Math.max(0, Math.ceil((end - Date.now()) / 1000))), 250);
    return () => clearInterval(timer);
  }, [over]);
  return left;
}
