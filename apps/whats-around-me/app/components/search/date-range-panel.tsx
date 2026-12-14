import { useState } from "react";

import { useMessages } from "../../hooks/use-messages";
import { useToday } from "../../hooks/use-today";
import type { DayRange } from "../../models/day-range";
import { presetRange, type DatePreset } from "./date-presets";

type Props = {
  current: DayRange | null;
  /** A range to search, or null for "any date" (the default two months). */
  onApply: (range: DayRange | null) => void;
  onClose: () => void;
};

const PRESETS: DatePreset[] = ["today", "weekend", "nextWeek"];

/** "When?": quick choices, or two dates. Past days cannot be picked. */
export function DateRangePanel({ current, onApply, onClose }: Props) {
  const t = useMessages();
  const today = useToday();
  const [from, setFrom] = useState(current?.from ?? today);
  const [to, setTo] = useState(current?.to ?? today);

  return (
    <div
      role="dialog"
      aria-label={t.dates.title}
      onKeyDown={(event) => event.key === "Escape" && onClose()}
      className="date-panel grid gap-4 rounded-card border border-line-strong bg-surface p-4 shadow-sm"
    >
      <h2 className="text-sm font-extrabold">{t.dates.title}</h2>

      <div className="flex flex-wrap gap-2">
        {PRESETS.map((preset) => (
          <button
            key={preset}
            type="button"
            onClick={() => onApply(presetRange(preset, today))}
            className="rounded-full border border-line-strong px-3 py-1.5 text-sm font-semibold transition-colors hover:border-accent hover:bg-accent-soft hover:text-accent-ink"
          >
            {t.dates[preset]}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-2 gap-3">
        <DateField id="date-from" label={t.dates.from} value={from} min={today} onChange={(day) => {
          setFrom(day);
          if (to < day) setTo(day);
        }} />
        <DateField id="date-to" label={t.dates.to} value={to} min={from} onChange={setTo} />
      </div>

      <div className="flex justify-between gap-2">
        <button type="button" onClick={() => onApply(null)} className="text-sm font-bold text-ink-muted underline underline-offset-4">
          {t.dates.anyDate}
        </button>
        <button
          type="button"
          onClick={() => onApply({ from, to })}
          className="rounded-control bg-accent px-4 py-2 text-sm font-bold text-on-accent transition-transform active:scale-[0.98]"
        >
          {t.dates.apply}
        </button>
      </div>
    </div>
  );
}

function DateField(props: { id: string; label: string; value: string; min: string; onChange: (day: string) => void }) {
  return (
    <div className="grid gap-1">
      <label htmlFor={props.id} className="text-xs font-bold tracking-wider text-ink-muted uppercase">
        {props.label}
      </label>
      <input
        id={props.id}
        type="date"
        value={props.value}
        min={props.min}
        required
        onChange={(event) => event.target.value && props.onChange(event.target.value)}
        className="rounded-control border border-line-strong bg-background px-2 py-2 text-sm font-semibold transition-colors focus-visible:border-accent focus-visible:outline-none"
      />
    </div>
  );
}
