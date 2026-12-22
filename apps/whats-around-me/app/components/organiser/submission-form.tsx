import { useEffect, useRef, useState } from "react";
import { Checkbox } from "@heroui/react";
import { Form } from "react-router";

import { useMessages } from "../../hooks/use-messages";
import { useToday } from "../../hooks/use-today";
import { EVENT_CATEGORIES } from "../../models/event";
import { pictureUrl, type Submission } from "../../models/event-submission";
import type { SubmissionErrors } from "../../services/submissions/submission-input";
import type { SubmissionProblem } from "../../services/submissions/submission-request";
import { ChoiceField } from "../forms/choice-field";
import { SubmitButton } from "../forms/submit-button";
import { TextField } from "../forms/text-field";
import { Notice } from "../ui/notice";
import { ExtraFields } from "./extra-fields";
import { PictureField } from "./picture-field";
import { PlaceFields } from "./place-fields";
import { WhenFields } from "./when-fields";

type Props = {
  title: string;
  /** The event being edited; null for a new one. */
  submission: Submission | null;
  /** What the author wrote last time, so it is asked once. */
  known: { organiserName: string; contact: string; phone: string };
  problem: SubmissionProblem | undefined;
};

/**
 * One form, in the order people think of an event: the picture (a photo or the poster), what it is, when, where, the
 * details, who organises it. Everything is open: nothing is hidden behind a choice.
 */
export function SubmissionForm({ title, submission, known, problem }: Props) {
  const messages = useMessages();
  const t = messages.organiser;
  const today = useToday();
  const sent = submission?.details ?? null;
  const form = useRef<HTMLFormElement>(null);
  const { errors, correct } = useCorrections(problem);

  // After a refused send, the first wrong field comes into view.
  useEffect(() => {
    if (problem) form.current?.querySelector("[data-invalid]")?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [problem]);

  return (
    <Form ref={form} onChange={(event) => correct((event.target as unknown as HTMLInputElement).name)} method="post" encType="multipart/form-data" noValidate className="animate-fade-in mx-auto grid w-full max-w-md gap-6 md:max-w-4xl">
      <div className="grid gap-2">
        <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
        <p className="text-muted">{t.formIntro}</p>
      </div>

      <div className="grid gap-6 md:grid-cols-[19rem_minmax(0,1fr)] md:gap-10">
        <div className="md:sticky md:top-6 md:self-start">
          <PictureField sentUrl={submission?.picture ? pictureUrl(submission.picture) : null} error={pictureError(problem, t.picture)} />
        </div>

        <div className="grid gap-5">
          <TextField name="title" label={t.title} required maxLength={150} defaultValue={sent?.title} error={errors.title && t.errors.title} />
          <ChoiceField
            name="category"
            label={t.category}
            options={EVENT_CATEGORIES.map((value) => ({ value, label: value === "other" ? t.otherCategory : messages.category[value] }))}
            defaultValue={sent?.category}
            error={errors.category && t.errors.category}
          />
          <WhenFields sent={sent} today={today} errors={errors} />
          <PlaceFields sent={sent} error={errors.address ? t.errors.address : null} />

          <ExtraFields sent={sent} errors={errors} />

          <div className="grid gap-5 border-t border-separator pt-5 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <TextField name="organiserName" label={t.organiserName} hint={t.organiserNameHint} required maxLength={100} defaultValue={known.organiserName} error={errors.organiserName && t.errors.organiserName} />
            </div>
            <TextField name="contact" type="email" label={t.contact} hint={t.contactHint} required maxLength={200} defaultValue={known.contact} error={errors.contact && t.errors.contact} />
            <TextField name="phone" type="tel" label={t.phone} hint={t.contactHint} maxLength={30} defaultValue={known.phone} error={errors.phone && t.errors.phone} />
          </div>
          <div data-invalid={errors.rights} className="grid gap-1">
            <Checkbox name="rights" value="on" onChange={() => correct("rights")} isInvalid={Boolean(errors.rights)}>
              <Checkbox.Content className="items-start">
                <Checkbox.Control className="mt-0.5 border border-border-strong">
                  <Checkbox.Indicator />
                </Checkbox.Control>
                <span className="text-sm leading-snug">{t.rights}</span>
              </Checkbox.Content>
            </Checkbox>
            {errors.rights && <p className="ps-7 text-xs text-danger">{t.errors.rights}</p>}
          </div>

          {problem && (problem.tooManyWaiting || problem.picture || Object.keys(errors).length > 0) && (
            <Notice tone="warning" role="alert">
              {problem.tooManyWaiting ? t.tooManyWaiting : t.fixErrors}
            </Notice>
          )}
          <div className="grid gap-2 text-center text-sm text-muted">
            <SubmitButton>{t.send}</SubmitButton>
            {t.sendHint}
          </div>
        </div>
      </div>
    </Form>
  );
}

/** The errors still on screen: each one goes away as soon as its field changes, and all come back with a new answer. */
function useCorrections(problem: SubmissionProblem | undefined) {
  const [corrected, setCorrected] = useState<{ problem: SubmissionProblem | undefined; fields: string[] }>({ problem, fields: [] });
  const fields = corrected.problem === problem ? corrected.fields : [];
  const errors = Object.fromEntries(Object.entries(problem?.errors ?? {}).filter(([field]) => !fields.includes(field))) as SubmissionErrors;
  return { errors, correct: (field: string) => problem && setCorrected({ problem, fields: [...fields, field] }) };
}

function pictureError(problem: SubmissionProblem | undefined, t: { missing: string; unreadable: string }): string | null {
  if (problem?.picture === "unreadable") return t.unreadable;
  return problem?.picture === "missing" ? t.missing : null;
}
