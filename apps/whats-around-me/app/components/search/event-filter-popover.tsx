import { useState } from "react";
import { Button, Label, Popover, Switch, ToggleButton } from "@heroui/react";

import { useMessages } from "../../hooks/use-messages";
import { FILTER_KINDS, type FilterChoice } from "../../models/event-filter";
import { FilterIcon } from "../icons";

type Props = {
  current: FilterChoice[];
  /** Called at each choice: the list behind changes while the panel stays open. */
  onApply: (choices: FilterChoice[]) => void;
};

/** How many choices are on, over the icon: the button keeps its size. */
const COUNT = "animate-fade-in absolute top-1 right-0.5 grid size-4.5 place-items-center rounded-full bg-accent text-[0.6875rem] font-bold text-accent-foreground";
/** "All" and the eleven types: twelve cells fill the rows, three or two to a row. */
const GRID = "grid grid-cols-2 gap-1.5 min-[23rem]:grid-cols-3 min-[23rem]:gap-2";
const CELL =
  "h-10 w-full min-w-0 rounded-xl px-1 text-sm font-semibold min-[23rem]:h-11 md:h-11 [--toggle-button-bg-selected:var(--foreground)] [--toggle-button-bg-selected-hover:var(--foreground)] [--toggle-button-fg-selected:var(--background)]";

/** "What?": a button in the search bar, and the panel that opens at it with the types of event and the mark "18+". */
export function EventFilterPopover({ current, onApply }: Props) {
  const t = useMessages();
  const [isOpen, setIsOpen] = useState(false);
  const count = current.length;
  const adults = current.filter((choice) => choice === "adults");
  const set = (choice: FilterChoice, on: boolean) => onApply(on ? [...current, choice] : current.filter((other) => other !== choice));

  return (
    <Popover isOpen={isOpen} onOpenChange={setIsOpen}>
      <Button
        variant="ghost"
        aria-label={count > 0 ? t.filter.openWith(count) : t.filter.open}
        className={`relative size-11 min-w-11 px-0 md:h-11 ${count > 0 ? "text-accent-soft-foreground" : ""}`}
      >
        <FilterIcon className="size-5" />
        {count > 0 && (
          <span aria-hidden="true" className={COUNT}>
            {count}
          </span>
        )}
      </Button>
      <Popover.Content placement="bottom start" className="w-92 max-w-[calc(100vw-1.5rem)]">
        <Popover.Dialog className="grid max-h-[inherit] gap-4 overflow-y-auto p-4">
          <Popover.Arrow />
          <Popover.Heading className="text-lg font-bold tracking-tight">{t.filter.title}</Popover.Heading>
          <div role="group" aria-label={t.filter.types} className={GRID}>
            <ToggleButton isSelected={count === adults.length} onChange={() => onApply(adults)} className={CELL}>
              {t.filter.all}
            </ToggleButton>
            {FILTER_KINDS.map((kind) => (
              <ToggleButton key={kind} isSelected={current.includes(kind)} onChange={(on) => set(kind, on)} className={CELL}>
                {t.filter.choices[kind]}
              </ToggleButton>
            ))}
          </div>
          <Switch isSelected={adults.length > 0} onChange={(on) => set("adults", on)} className="w-full border-t border-separator pt-3 [--switch-control-bg:var(--border-strong)]">
            <Switch.Content className="flex min-h-11 w-full items-center justify-between gap-3">
              <Label className="text-[0.9375rem] font-semibold">{t.filter.choices.adults}</Label>
              <Switch.Control>
                <Switch.Thumb />
              </Switch.Control>
            </Switch.Content>
          </Switch>
          <Button fullWidth onPress={() => setIsOpen(false)}>
            {t.filter.done}
          </Button>
        </Popover.Dialog>
      </Popover.Content>
    </Popover>
  );
}
