import { useState } from "react";
import { Switch } from "@heroui/react";

import { useMessages } from "../../hooks/use-messages";
import type { SubmissionDetails } from "../../models/event-submission";
import type { SubmissionErrors } from "../../services/submissions/submission-input";
import { TextField } from "../forms/text-field";

type Props = { sent: SubmissionDetails | null; today: string; errors: SubmissionErrors };

/** When it is: the phone's own date and time pickers, and a last day only for events of several days. */
export function WhenFields({ sent, today, errors }: Props) {
  const t = useMessages().organiser;
  const [severalDays, setSeveralDays] = useState(sent !== null && sent.lastDay !== sent.firstDay);
  const [firstDay, setFirstDay] = useState(sent?.firstDay ?? "");
  return (
    <div className="grid gap-3">
      <TextField name="firstDay" type="date" label={t.day} required min={today} value={firstDay} onChange={setFirstDay} error={errors.firstDay && t.errors.firstDay} />
      <Switch isSelected={severalDays} onChange={setSeveralDays} className="justify-self-start [--switch-control-bg:var(--border-strong)]">
        {/* Only Switch.Content reacts to taps, so the drawn switch is inside it. */}
        <Switch.Content>
          <Switch.Control>
            <Switch.Thumb />
          </Switch.Control>
          {t.severalDays}
        </Switch.Content>
      </Switch>
      {severalDays && (
        <div className="animate-fade-in">
          <TextField name="lastDay" type="date" label={t.lastDay} required min={firstDay || today} defaultValue={sent?.lastDay} error={errors.lastDay && t.errors.lastDay} />
        </div>
      )}
      <div className="grid grid-cols-2 gap-3">
        <TextField name="startTime" type="time" label={t.startTime} defaultValue={sent?.startTime ?? undefined} />
        <TextField name="endTime" type="time" label={t.endTime} defaultValue={sent?.endTime ?? undefined} />
      </div>
    </div>
  );
}
