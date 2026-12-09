import { useMessages } from "../../hooks/use-messages";
import { Spinner } from "../spinner";

const PLACEHOLDER_CARDS = 3;

/**
 * Shown while the server looks for events: a message and grey cards shaped like the real ones,
 * so the page does not jump when the results arrive.
 */
export function SearchingState({ place }: { place: string }) {
  const t = useMessages();
  return (
    <section aria-live="polite" aria-busy="true" className="animate-fade-in grid gap-3">
      <p className="flex items-center gap-2 text-sm font-bold text-accent-ink">
        <Spinner className="size-4" />
        {t.searching(place)}
      </p>
      {Array.from({ length: PLACEHOLDER_CARDS }, (_, index) => (
        <div
          key={index}
          className="grid grid-cols-[3.25rem_1fr] gap-3 rounded-card border border-line bg-surface p-3"
          style={{ animationDelay: `${index * 120}ms` }}
        >
          <div className="h-14 animate-pulse rounded-control bg-accent-soft" />
          <div className="grid content-start gap-2 pt-1">
            <div className="h-2.5 w-16 animate-pulse rounded-full bg-line" />
            <div className="h-4 w-3/4 animate-pulse rounded-full bg-line" />
            <div className="h-3 w-full animate-pulse rounded-full bg-line" />
          </div>
        </div>
      ))}
    </section>
  );
}
