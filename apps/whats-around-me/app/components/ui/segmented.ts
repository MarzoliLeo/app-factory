/**
 * The look of a two- or three-way switch (Sign in | Create account, EN | IT): a soft track with the chosen option
 * raised on a surface. Used on links and form buttons, which HeroUI's Tabs cannot be (they need JavaScript to work).
 */
export const segmentedTrack = "grid auto-cols-fr grid-flow-col gap-1 rounded-field bg-default p-1";

export function segmentedItem(active: boolean) {
  return `rounded-[calc(var(--radius-field)-4px)] text-center transition-colors ${
    active ? "bg-segment text-foreground shadow-surface" : "text-muted hover:text-foreground"
  }`;
}
