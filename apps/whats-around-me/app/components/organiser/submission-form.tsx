import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Button } from "@heroui/react";
import { Form, useNavigate } from "react-router";

import { useFormStep } from "../../hooks/use-form-step";
import { useMessages } from "../../hooks/use-messages";
import { useToday } from "../../hooks/use-today";
import { useWrittenForm } from "../../hooks/use-written-form";
import { EVENT_CATEGORIES } from "../../models/event";
import type { Submission } from "../../models/event-submission";
import { detailsOf, type SubmissionDraft } from "../../models/submission-draft";
import { errorsOf, firstWrongStep, hashOf, STEPS, type Step } from "../../models/submission-steps";
import { parseSubmission, type SubmissionErrors } from "../../services/submissions/submission-input";
import type { SubmissionProblem } from "../../services/submissions/submission-request";
import { CheckField } from "../forms/check-field";
import { ChoiceField } from "../forms/choice-field";
import { SubmitButton } from "../forms/submit-button";
import { TextField } from "../forms/text-field";
import { Notice } from "../ui/notice";
import { ExtraFields } from "./extra-fields";
import { FeatureOffer, type Featuring } from "./feature-offer";
import { PicturesField } from "./pictures-field";
import { PlaceFields } from "./place-fields";
import { StepHeader } from "./step-header";
import { StepsSummary } from "./steps-summary";
import { WhenFields } from "./when-fields";

const LAST = STEPS.length - 1;
const tickBox = "rounded-card border border-border p-4";

type Props = {
  /** What the whole form does, for screen readers: on screen there is the question. */
  title: string;
  /** The event being edited; null for a new one. */
  submission: Submission | null;
  /** Half written before, in this browser. */
  draft?: SubmissionDraft | null;
  /** Whose draft is kept while writing; without it nothing is (an event already sent stays as it was). */
  draftOwner?: string;
  onDiscard?: () => void;
  /** What the author wrote last time, so it is asked once. */
  known: { organiserName: string; contact: string; phone: string };
  /** For a new event: whether it can go on top of the searches. An event already sent does it from "My events". */
  featuring?: Featuring;
  problem: SubmissionProblem | undefined;
};

/**
 * An event, one question at a time (proposal B, chosen by Leo on 2026-12-30). It is one form all along: the questions not
 * on screen are only hidden, so nothing written is lost and the server receives everything together. Going on checks the
 * question with the server's own rules.
 */
export function SubmissionForm({ title, submission, draft = null, draftOwner, onDiscard, known, featuring, problem }: Props) {
  const messages = useMessages();
  const { organiser: t, plans } = messages;
  const today = useToday();
  const navigate = useNavigate();
  const form = useRef<HTMLFormElement>(null);
  const { step, show } = useFormStep();
  const { written, noteChange, save, pause } = useWrittenForm(form, draftOwner ?? null, step);
  const [errors, setErrors] = useState<SubmissionErrors>({});
  /** Kept here: the router forgets the server's answer at the next question. */
  const [refused, setRefused] = useState<SubmissionProblem | null>(null);
  const [complaints, setComplaints] = useState(0);
  const [notKept, setNotKept] = useState(false);
  const sent = submission?.details ?? (draft && detailsOf(draft));
  const [adultsOnly, setAdultsOnly] = useState(sent?.adultsOnly ?? false);
  const contacts = { ...known, ...(draft && { organiserName: draft.fields.organiserName ?? "", contact: draft.fields.contact ?? "", phone: draft.fields.phone ?? "" }) };

  function complain(wrong: SubmissionErrors) {
    setErrors(wrong);
    setComplaints((count) => count + 1);
  }

  /** Back to any question; on to one only when those before it are answered. */
  function goTo(target: number) {
    if (target > step) {
      const parsed = parseSubmission(new FormData(form.current!), today);
      const wrong = parsed.ok ? null : firstWrongStep(parsed.errors, step, target);
      if (!parsed.ok && wrong !== null) {
        complain(errorsOf(STEPS[wrong], parsed.errors));
        return show(wrong);
      }
    }
    setErrors({});
    show(target);
  }

  // One button, "Next" and at the end "Send": so Enter in a field also goes on, instead of sending.
  function onSubmit(event: React.FormEvent) {
    const parsed = parseSubmission(new FormData(form.current!), today);
    if (step < LAST) {
      event.preventDefault();
      goTo(step + 1);
    } else if (!parsed.ok) {
      event.preventDefault();
      complain(parsed.errors);
      show(firstWrongStep(parsed.errors) ?? LAST);
    } else {
      // Nothing is saved behind the send: the draft goes when the server has the event.
      pause();
    }
  }

  // The server refused it: back to the question it is about.
  useLayoutEffect(() => {
    if (!problem) return;
    setRefused(problem);
    complain(problem.errors);
    show(problem.picture ? 0 : (firstWrongStep(problem.errors) ?? LAST), true);
  }, [problem]);

  // The first wrong field comes into view.
  useEffect(() => {
    if (complaints > 0) form.current?.querySelector("section:not([hidden]) [data-invalid]")?.scrollIntoView({ block: "center", behavior: "smooth" });
  }, [complaints]);

  function correct(...fields: string[]) {
    setErrors((before) => (fields.some((field) => field in before) ? Object.fromEntries(Object.entries(before).filter(([field]) => !fields.includes(field))) : before));
    setNotKept(false);
    noteChange();
  }

  const leave = () => navigate("/my-events", { viewTransition: true });
  async function saveAndLeave() {
    if (await save()) void leave();
    else setNotKept(true);
  }

  const question = (name: Step) => ({ name, shown: STEPS[step] === name, title: t.steps.titles[name], hint: t.steps.hints[name] });
  return (
    <div className="step-form [&_[slot=description]]:text-balance [&_p]:text-balance mx-auto grid w-full max-w-md gap-5 md:max-w-5xl md:grid-cols-[minmax(0,1fr)_20rem] md:gap-14">
      <Form
        ref={form}
        method="post"
        // Refused, it stays on the last question, where the reason is; without the # it would start again from the first.
        action={hashOf(LAST)}
        encType="multipart/form-data"
        replace
        noValidate
        aria-label={title}
        onSubmit={onSubmit}
        onChange={(event) => correct((event.target as unknown as HTMLInputElement).name)}
        className="grid min-w-0 content-start gap-7 max-md:gap-5"
      >
        <StepHeader step={step} exitLabel={draftOwner ? t.steps.saveAndExit : t.steps.exit} onBack={() => (step === 0 ? void saveAndLeave() : goTo(step - 1))} onExit={() => void saveAndLeave()} onGo={goTo} />

        {notKept && (
          <Notice tone="warning" role="alert">
            {t.draft.notKept}{" "}
            <button type="button" onClick={leave} className="cursor-pointer underline underline-offset-3">
              {t.draft.exitAnyway}
            </button>
          </Notice>
        )}
        {draft && step === 0 && (
          <Notice role="status">
            {t.draft.resumed}{" "}
            <button type="button" onClick={onDiscard} className="cursor-pointer underline underline-offset-3">
              {t.draft.restart}
            </button>
          </Notice>
        )}

        <Question {...question("show")}>
          <PicturesField sent={submission?.pictures ?? []} kept={draft?.files ?? []} onChange={noteChange} error={refused?.picture === "unreadable" ? t.picture.unreadable : null} />
          <TextField name="title" label={t.title} required maxLength={150} defaultValue={sent?.title} error={errors.title && t.errors.title} />
          <ChoiceField
            required
            name="category"
            label={t.category}
            options={EVENT_CATEGORIES.map((value) => ({ value, label: value === "other" ? t.otherCategory : messages.category[value] }))}
            defaultValue={sent?.category}
            error={errors.category && t.errors.category}
          />
        </Question>

        <Question {...question("when")}>
          <WhenFields sent={sent} today={today} errors={errors} onChange={() => correct("firstDay", "lastDay")} />
        </Question>

        <Question {...question("where")}>
          <PlaceFields sent={sent} shown={STEPS[step] === "where"} day={written.fields.firstDay} error={errors.address ? t.errors.address : null} onChange={() => correct("address")} />
        </Question>

        <Question {...question("details")}>
          <ExtraFields sent={sent} errors={errors} />
          <div className="grid gap-5 border-t border-separator pt-6 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <TextField name="organiserName" label={t.organiserName} hint={t.organiserNameHint} required maxLength={100} defaultValue={contacts.organiserName} error={errors.organiserName && t.errors.organiserName} />
            </div>
            <TextField name="contact" type="email" label={t.contact} hint={t.contactHint} required maxLength={200} defaultValue={contacts.contact} error={errors.contact && t.errors.contact} />
            <TextField name="phone" type="tel" label={t.phone} maxLength={30} defaultValue={contacts.phone} error={errors.phone && t.errors.phone} />
          </div>
          <div className="grid gap-3">
            <div className={tickBox}>
              <CheckField name="adultsOnly" hint={t.adultsOnlyHint} defaultSelected={sent?.adultsOnly} onChange={setAdultsOnly}>
                <span className="text-base leading-snug font-bold">{t.adultsOnly}</span>
              </CheckField>
            </div>
            {featuring && <FeatureOffer {...featuring} chosen={draft?.fields.feature === "on"} adultsOnly={adultsOnly} />}
            <div className={tickBox}>
              <CheckField name="rights" error={errors.rights && t.errors.rights}>
                <span>
                  {t.rights} <span aria-hidden="true" className="text-danger">*</span>
                </span>
              </CheckField>
            </div>
          </div>
          {(refused?.tooManyWaiting || refused?.monthlyLimit) && (
            <Notice tone="warning" role="alert">
              {refused.monthlyLimit ? plans.monthlyLimit : t.tooManyWaiting}
            </Notice>
          )}
          {refused?.notSent && (
            <Notice tone="warning" role="alert">
              {t.notSent(refused.notSent)}
            </Notice>
          )}
          <Notice tone="info">{t.sendHint}</Notice>
        </Question>

        <div className="flex gap-3 max-md:fixed max-md:inset-x-0 max-md:bottom-0 max-md:z-10 max-md:border-t max-md:border-separator max-md:bg-background max-md:px-4 max-md:pt-3 max-md:pb-[max(1rem,env(safe-area-inset-bottom))]">
          {step > 0 && (
            <Button variant="secondary" size="lg" onPress={() => goTo(step - 1)} className="max-md:hidden">
              {t.steps.back}
            </Button>
          )}
          <div className="max-md:flex-1 md:min-w-40">
            <SubmitButton>{step < LAST ? t.steps.next : t.send}</SubmitButton>
          </div>
        </div>
      </Form>
      <StepsSummary written={written} step={step} onGo={goTo} />
    </div>
  );
}

type QuestionProps = { name: Step; shown: boolean; title: string; hint: string | null; children: React.ReactNode };

/** One question. When it comes on screen its title takes the focus: screen readers say what is being asked. */
function Question({ name, shown, title, hint, children }: QuestionProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  const wasShown = useRef(shown);
  useEffect(() => {
    if (shown && !wasShown.current) heading.current?.focus({ preventScroll: true });
    wasShown.current = shown;
  }, [shown]);
  return (
    <section hidden={!shown} aria-labelledby={`question-${name}`} className="question grid gap-6 max-md:gap-5 [&[hidden]]:hidden">
      <div className="grid gap-1.5">
        <h1 ref={heading} id={`question-${name}`} tabIndex={-1} className="text-3xl font-extrabold tracking-tight outline-none md:text-4xl">
          {title}
        </h1>
        {hint && <p className="text-sm text-muted">{hint}</p>}
      </div>
      {children}
    </section>
  );
}
