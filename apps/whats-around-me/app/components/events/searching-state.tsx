import { Card, Skeleton, Spinner } from "@heroui/react";

import { useMessages } from "../../hooks/use-messages";

const PLACEHOLDER_CARDS = 3;

/**
 * Shown while the server looks for events: a message and placeholder cards (HeroUI Skeleton) shaped like the real
 * ones, so the page does not jump when the results arrive.
 */
export function SearchingState({ place }: { place: string }) {
  const t = useMessages();
  return (
    <section aria-live="polite" aria-busy="true" className="animate-fade-in grid gap-3">
      <p className="flex items-center gap-2 text-sm font-semibold text-accent-soft-foreground">
        <Spinner color="current" size="sm" />
        {t.searching(place)}
      </p>
      {Array.from({ length: PLACEHOLDER_CARDS }, (_, index) => (
        <Card key={index} className="grid grid-cols-[3rem_minmax(0,1fr)_5rem] gap-3 p-3.5">
          <Skeleton className="h-15 rounded-xl" />
          <div className="grid content-start gap-2 pt-1">
            <Skeleton className="h-3 w-16 rounded-full" />
            <Skeleton className="h-4 w-3/4 rounded-full" />
            <Skeleton className="h-3 w-full rounded-full" />
          </div>
          <Skeleton className="size-20 rounded-xl" />
        </Card>
      ))}
    </section>
  );
}
