import { Skeleton, Spinner } from "@heroui/react";

import { useMessages } from "../../hooks/use-messages";
import { cardGrid } from "../ui/card-grid";
import { besideSign } from "./event-card/event-cover";

const PLACEHOLDER_CARDS = 3;

/**
 * Shown while the server looks for events: a message and placeholder cards (HeroUI Skeleton) shaped like the real
 * ones, so the page does not jump when the results arrive.
 */
export function SearchingState({ place }: { place: string }) {
  const t = useMessages();
  return (
    <section aria-live="polite" aria-busy="true" className="animate-fade-in grid gap-4">
      <p className="flex min-h-10 items-center gap-2 font-semibold text-accent-soft-foreground">
        <Spinner color="current" size="sm" />
        {t.searching(place)}
      </p>
      <PlaceholderCards />
    </section>
  );
}

export function PlaceholderCards() {
  return (
    <div className={cardGrid}>
      {Array.from({ length: PLACEHOLDER_CARDS }, (_, index) => (
        <div key={index}>
          <Skeleton className="aspect-[5/3] rounded-card" />
          <div className={`grid min-h-16 content-start gap-2.5 ${besideSign}`}>
            <Skeleton className="h-4 w-4/5 rounded-full" />
            <Skeleton className="h-3 w-3/5 rounded-full" />
          </div>
        </div>
      ))}
    </div>
  );
}
