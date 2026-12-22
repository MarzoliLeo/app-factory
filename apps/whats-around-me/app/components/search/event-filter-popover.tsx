import { useState } from "react";
import { Button, Popover } from "@heroui/react";

import { useMessages } from "../../hooks/use-messages";
import { EVENT_CATEGORIES } from "../../models/event";
import { FILTER_GROUPS, type FilterChoice } from "../../models/event-filter";
import { FilterIcon } from "../icons";
import { ChoiceChip } from "../ui/choice-chip";

type Props = {
  current: FilterChoice[];
  /** Called at each choice: the list behind changes while the panel stays open. */
  onApply: (choices: FilterChoice[]) => void;
  /** Inside the map's search bar: the bare icon. */
  inBar?: boolean;
};

const ROUND = "relative size-10 min-w-10 shrink-0 overflow-visible rounded-full px-0 md:h-10";
const EMPTY = `${ROUND} bg-default`;
const ACTIVE = `${ROUND} bg-foreground text-background hover:bg-foreground`;
const IN_BAR = "relative size-11 min-w-11 px-0 md:h-11";
/** How many choices are on, over the icon: the button keeps its size. */
const COUNT = "animate-fade-in absolute grid size-4.5 place-items-center rounded-full bg-accent text-[0.6875rem] font-bold text-accent-foreground";

/** "What?": one button, and the panel that opens at it with the types of event, the private ones and those for adults. */
export function EventFilterPopover({ current, onApply, inBar = false }: Props) {
  const t = useMessages();
  const [isOpen, setIsOpen] = useState(false);
  const count = current.length;
  const choose = (choice: FilterChoice, on: boolean) => onApply(on ? [...current, choice] : current.filter((other) => other !== choice));
  const chip = (choice: FilterChoice) => (
    <ChoiceChip key={choice} isSelected={current.includes(choice)} onChange={(on) => choose(choice, on)}>
      {t.filter.choices[choice]}
    </ChoiceChip>
  );

  return (
    <Popover isOpen={isOpen} onOpenChange={setIsOpen}>
      <Button variant="ghost" aria-label={count > 0 ? t.filter.openWith(count) : t.filter.open} className={inBar ? `${IN_BAR} ${count > 0 ? "text-accent-soft-foreground" : ""}` : count > 0 ? ACTIVE : EMPTY}>
        <FilterIcon className="size-5" />
        {count > 0 && (
          <span aria-hidden="true" className={`${COUNT} ${inBar ? "top-1 right-0.5" : "-top-1 -right-1 ring-2 ring-background"}`}>
            {count}
          </span>
        )}
      </Button>
      <Popover.Content placement="bottom end" className="w-88 max-w-[calc(100vw-1.5rem)]">
        <Popover.Dialog className="grid max-h-[inherit] gap-4 overflow-y-auto p-4">
          <Popover.Arrow />
          <Popover.Heading className="text-lg font-bold tracking-tight">{t.filter.title}</Popover.Heading>
          <div role="group" aria-label={t.filter.types} className="flex flex-wrap gap-2">
            {EVENT_CATEGORIES.map(chip)}
          </div>
          <div role="group" aria-label={t.filter.only} className="grid gap-2 border-t border-separator pt-3">
            <p className="text-sm font-semibold text-muted">{t.filter.only}</p>
            <div className="flex flex-wrap gap-2">{FILTER_GROUPS.map(chip)}</div>
          </div>
          <div className="flex justify-end gap-2">
            <Button size="sm" variant="tertiary" isDisabled={count === 0} onPress={() => onApply([])}>
              {t.filter.clear}
            </Button>
            <Button size="sm" onPress={() => setIsOpen(false)}>
              {t.filter.done}
            </Button>
          </div>
        </Popover.Dialog>
      </Popover.Content>
    </Popover>
  );
}
