import { useEffect, useState } from "react";

/** The width from which the app lays itself out for a computer (Tailwind's "md"). */
const WIDE = "(min-width: 768px)";

/** True on a computer-sized window; false on a phone, and on the server, where there is no window. */
export function useWideScreen(): boolean {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const query = window.matchMedia(WIDE);
    const update = () => setWide(query.matches);
    update();
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, []);
  return wide;
}
