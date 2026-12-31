import { useLocale, useMessages } from "../../hooks/use-messages";
import { formatDayRange } from "../../i18n/format";
import type { EventCategory } from "../../models/event";
import type { WrittenForm } from "../../models/submission-draft";
import { STEPS, type Step } from "../../models/submission-steps";
import { CalendarIcon, CheckIcon, ImageIcon, PinIcon, UserIcon } from "../icons";

const ICONS = { show: ImageIcon, when: CalendarIcon, where: PinIcon, details: UserIcon };

type Props = { written: WrittenForm; step: number; onGo: (step: number) => void };

/** On a computer, beside the question: the answers so far. Each one leads back to its question. */
export function StepsSummary({ written, step, onGo }: Props) {
  const messages = useMessages();
  const { organiser: t } = messages;
  const locale = useLocale();
  const { title, category, firstDay, lastDay, startTime, endTime, address, latitude, venueName, organiserName, description } = written.fields;

  const kind = category && (category === "other" ? t.otherCategory : messages.category[category as EventCategory]);
  const times = startTime && (endTime ? `${startTime}–${endTime}` : startTime);
  const answers: Record<Step, { main: string | false; more: string }> = {
    show: { main: title?.trim() ?? "", more: [kind, written.pictures > 0 && t.steps.photos(written.pictures)].filter(Boolean).join(", ") },
    when: { main: Boolean(firstDay) && formatDayRange(firstDay, lastDay || firstDay, locale), more: times ?? "" },
    where: { main: Boolean(latitude) && address, more: venueName ?? "" },
    details: { main: Boolean(description?.trim()) && organiserName, more: "" },
  };

  return (
    <aside aria-label={t.steps.soFar} className="hidden rounded-card bg-accent-soft p-6 md:sticky md:top-6 md:block md:self-start">
      <h2 className="mb-2 text-lg font-extrabold">{t.steps.soFar}</h2>
      <ol className="divide-y divide-border-strong/50">
        {STEPS.map((name, index) => {
          const { main, more } = answers[name];
          const here = index === step;
          const done = Boolean(main) && !here;
          const Icon = done ? CheckIcon : ICONS[name];
          return (
            <li key={name}>
              <button type="button" onClick={() => onGo(index)} aria-current={here ? "step" : undefined} className="flex min-h-16 w-full cursor-pointer items-center gap-3.5 rounded-field py-2 text-left focus-visible:outline-2 focus-visible:outline-focus">
                <Icon className={`size-5 shrink-0 ${done || here ? "text-accent-soft-foreground" : "text-muted"}`} />
                <span className="grid min-w-0">
                  <span className={`truncate ${main || here ? "font-bold" : "text-muted"}`}>{main || t.steps.names[name]}</span>
                  {(more || (here && !main)) && <span className="truncate text-sm text-muted">{more || t.steps.choosing}</span>}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </aside>
  );
}
