import { useEffect, useRef, useState } from "react";
import { Button, Checkbox } from "@heroui/react";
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
import { ChevronDownIcon } from "../icons";
import { segmentedItem, segmentedTrack } from "../ui/segmented";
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
  known: { organiserName: string; contact: string };
  problem: SubmissionProblem | undefined;
};

/**
 * One form for the two ways to start: with the poster ready (picture, title, day and place, the rest folded away) or
 * from scratch (everything open, the description required). Switching keeps what was already written.
 */
export function SubmissionForm({ title, submission, known, problem }: Props) {
  const messages = useMessages();
  const t = messages.organiser;
  const today = useToday();
  const sent = submission?.details ?? null;
  const [poster, setPoster] = useState(sent?.poster ?? true);
  const [showExtra, setShowExtra] = useState(Boolean(sent?.description || sent?.admission || sent?.link));
  const form = useRef<HTMLFormElement>(null);
  const { errors, correct } = useCorrections(problem);
  const extraOpen = !poster || showExtra || Boolean(errors.link || errors.description);

  // After a refused send, the first wrong field comes into view.
  useEffect(() => {
    if (problem) form.current?.querySelector("[data-invalid]")?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [problem]);

  return (
    <Form ref={form} onChange={(event) => correct((event.target as unknown as HTMLInputElement).name)} method="post" encType="multipart/form-data" noValidate className="animate-fade-in mx-auto grid w-full max-w-md gap-6 md:max-w-4xl">
      <div className="grid gap-4">
        <h1 className="text-2xl font-extrabold tracking-tight">{title}</h1>
        <div role="group" aria-label={t.mode.label} className={`${segmentedTrack} max-w-md`}>
          {[true, false].map((option) => (
            <button
              key={String(option)}
              type="button"
              aria-pressed={poster === option}
              onClick={() => setPoster(option)}
              className={`h-11 cursor-pointer font-semibold ${segmentedItem(poster === option)}`}
            >
              {option ? t.mode.poster : t.mode.scratch}
            </button>
          ))}
        </div>
        <p className="text-muted">{poster ? t.modeHint.poster : t.modeHint.scratch}</p>
      </div>
      <input type="hidden" name="poster" value={poster ? "1" : ""} />

      <div className="grid gap-6 md:grid-cols-[19rem_minmax(0,1fr)] md:gap-10">
        <div className="md:sticky md:top-6 md:self-start">
          <PictureField poster={poster} sentUrl={submission?.picture ? pictureUrl(submission.picture) : null} error={pictureError(problem, poster, t.picture)} />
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

          {/* Folded, not removed: what is written there is sent anyway. */}
          {!extraOpen && (
            <Button variant="ghost" onPress={() => setShowExtra(true)} className="-ml-4 justify-self-start">
              <ChevronDownIcon className="size-4" />
              {t.details}
            </Button>
          )}
          <div hidden={!extraOpen} className={extraOpen ? "animate-fade-in" : undefined}>
            <ExtraFields sent={sent} errors={errors} descriptionRequired={!poster} />
          </div>

          <div className="grid gap-5 border-t border-separator pt-5 sm:grid-cols-2">
            <TextField name="organiserName" label={t.organiserName} hint={t.organiserNameHint} required maxLength={100} defaultValue={known.organiserName} error={errors.organiserName && t.errors.organiserName} />
            <TextField name="contact" label={t.contact} hint={t.contactHint} required maxLength={200} defaultValue={known.contact} error={errors.contact && t.errors.contact} />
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

function pictureError(problem: SubmissionProblem | undefined, poster: boolean, t: { missing: string; unreadable: string }): string | null {
  if (problem?.picture === "unreadable") return t.unreadable;
  return problem?.picture === "missing" && poster ? t.missing : null;
}
