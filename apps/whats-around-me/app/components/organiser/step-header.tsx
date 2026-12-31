import { Button } from "@heroui/react";

import { useMessages } from "../../hooks/use-messages";
import { STEPS } from "../../models/submission-steps";
import { ArrowLeftIcon } from "../icons";

type Props = {
  step: number;
  exitLabel: string;
  onBack: () => void;
  onExit: () => void;
  onGo: (step: number) => void;
};

/** Where one is among the questions, the way back and the way out. On a phone it takes the place of the app's header. */
export function StepHeader({ step, exitLabel, onBack, onExit, onGo }: Props) {
  const t = useMessages().organiser.steps;
  return (
    <div className="grid gap-3 max-md:pt-[env(safe-area-inset-top)]">
      <div className="flex min-h-11 items-center gap-3">
        <Button isIconOnly variant="ghost" aria-label={t.back} onPress={onBack} className="size-11 min-w-11 bg-default md:hidden">
          <ArrowLeftIcon className="size-5" />
        </Button>
        <span className="text-sm font-semibold text-muted">{t.position(step + 1, STEPS.length)}</span>
        <Button variant="ghost" onPress={onExit} className="ml-auto border-2 border-accent text-foreground">
          {exitLabel}
        </Button>
      </div>
      <div className="flex gap-1.5">
        {STEPS.map((name, index) => (
          <button
            key={name}
            type="button"
            aria-label={t.names[name]}
            aria-current={index === step ? "step" : undefined}
            onClick={() => onGo(index)}
            className="group flex-1 cursor-pointer rounded-full py-2 -my-2 focus-visible:outline-2 focus-visible:outline-focus"
          >
            <span className="block h-1.5 overflow-hidden rounded-full bg-border transition-colors group-hover:bg-border-strong">
              <span className={`block h-full origin-left rounded-full bg-accent transition-transform duration-300 ${index <= step ? "" : "scale-x-0"}`} />
            </span>
          </button>
        ))}
      </div>
    </div>
  );
}
