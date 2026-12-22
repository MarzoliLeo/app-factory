import { ToggleButton } from "@heroui/react";

type Props = {
  isSelected: boolean;
  onChange: (on: boolean) => void;
  /** Over the map: white with a shadow, and brown when chosen, to stand out on the streets. */
  onMap?: boolean;
  children: React.ReactNode;
};

const ON_PAGE = "[--toggle-button-bg-selected:var(--foreground)] [--toggle-button-bg-selected-hover:var(--foreground)] [--toggle-button-fg-selected:var(--background)]";
const ON_MAP =
  "shadow-md [--toggle-button-bg:var(--overlay)] [--toggle-button-bg-selected:var(--accent)] [--toggle-button-bg-selected-hover:var(--accent)] [--toggle-button-fg-selected:var(--accent-foreground)]";

/** One quick choice in a row (dates, distances): a HeroUI ToggleButton shaped as a pill, filled when chosen. */
export function ChoiceChip({ isSelected, onChange, onMap = false, children }: Props) {
  return (
    <ToggleButton
      isSelected={isSelected}
      onChange={onChange}
      className={`h-10 shrink-0 rounded-full px-3 text-[0.9375rem] font-semibold md:h-10 md:px-3.5 ${onMap ? ON_MAP : ON_PAGE}`}
    >
      {children}
    </ToggleButton>
  );
}

/** A row of chips that scrolls sideways on narrow phones, up to the screen's edges. */
export const chipRow = "-mx-4 flex items-center gap-2 overflow-x-auto px-4 py-1 -my-1 [scrollbar-width:none]";
