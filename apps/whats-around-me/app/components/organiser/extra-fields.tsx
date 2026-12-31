import { useState } from "react";

import { useMessages } from "../../hooks/use-messages";
import type { SubmissionDetails } from "../../models/event-submission";
import type { SubmissionErrors } from "../../services/submissions/submission-input";
import { ChoiceField } from "../forms/choice-field";
import { TextAreaField } from "../forms/text-area-field";
import { TextField } from "../forms/text-field";

type Props = { sent: Partial<SubmissionDetails> | null; errors: SubmissionErrors };

/** Description (required), entry and link. */
export function ExtraFields({ sent, errors }: Props) {
  const t = useMessages().organiser;
  const [admission, setAdmission] = useState<"" | "free" | "paid">(sent?.admission?.kind === "free" ? "free" : sent?.admission ? "paid" : "");
  return (
    <div className="grid gap-5">
      <TextAreaField
        name="description"
        label={t.description}
        placeholder={t.descriptionPlaceholder}
        required
        maxLength={4000}
        defaultValue={sent?.description ?? undefined}
        error={errors.description && t.errors.description}
      />
      <ChoiceField
        name="admission"
        label={t.admission.label}
        defaultValue={admission}
        onChange={setAdmission}
        options={[
          { value: "", label: t.admission.unknown },
          { value: "free", label: t.admission.free },
          { value: "paid", label: t.admission.paid },
        ]}
      />
      {admission === "paid" && (
        <div className="animate-fade-in">
          <TextField name="prices" label={t.prices} placeholder={t.pricesPlaceholder} maxLength={200} defaultValue={sent?.admission?.prices ?? undefined} />
        </div>
      )}
      <TextField name="link" type="url" label={t.link} maxLength={2000} defaultValue={sent?.link ?? undefined} error={errors.link && t.errors.link} />
    </div>
  );
}
