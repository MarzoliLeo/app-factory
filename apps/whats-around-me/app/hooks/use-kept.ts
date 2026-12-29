import { useState } from "react";

/** The value, or the last one there was: what a window says while it closes, what stays on the page under it. */
export function useKept<T extends object>(value: T | null): T | null {
  const [kept, keep] = useState(value);
  if (value && value !== kept) keep(value);
  return value ?? kept;
}
