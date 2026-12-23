/**
 * The panel that rises over the map when a pin is tapped: at the bottom on a phone, in the lower left corner on a
 * computer. Not a HeroUI Sheet: a sheet covers the page with a backdrop, and here the map must stay visible and
 * movable. The map's credits (OpenStreetMap licence) stay visible beside or under it.
 * "covered": another panel is over it; it waits underneath, scrolled where it was.
 */
export function MapPanel({ covered = false, children }: { covered?: boolean; children: React.ReactNode }) {
  return (
    <div className={`event-sheet absolute inset-x-2.5 bottom-9 z-10 max-h-[calc(100%-12rem)] overflow-y-auto rounded-card bg-overlay shadow-overlay [scrollbar-width:thin] md:right-auto md:bottom-4 md:left-4 md:w-96 ${covered ? "invisible" : ""}`}>
      {children}
    </div>
  );
}
