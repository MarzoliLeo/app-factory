import type { Pointed } from "../../hooks/use-pointed";

/** What the pointed mark says, right above it. Near an edge it slides inwards, so it never leaves the container. */
export function PointedLabel({ at, children }: { at: Pointed; children: React.ReactNode }) {
  return (
    <div
      role="status"
      className="animate-fade-in pointer-events-none absolute z-10 w-max max-w-64 rounded-lg bg-foreground px-3 py-2 text-sm leading-snug text-background shadow-lg"
      style={{ left: `${at.left}%`, top: at.top - 6, transform: `translate(-${at.left}%, -100%)` }}
    >
      {children}
    </div>
  );
}
