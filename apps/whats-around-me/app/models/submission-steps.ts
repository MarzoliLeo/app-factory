// The form of an event asks one thing at a time: which questions there are, in order, and what each one must have.

import type { SubmissionErrors, SubmissionField } from "../services/submissions/submission-input";

export const STEPS = ["show", "when", "where", "details"] as const;
export type Step = (typeof STEPS)[number];

const ASKED_AT: Record<SubmissionField, Step> = {
  title: "show",
  category: "show",
  firstDay: "when",
  lastDay: "when",
  address: "where",
  description: "details",
  link: "details",
  organiserName: "details",
  contact: "details",
  phone: "details",
  rights: "details",
};

/** What is wrong in one step only: the next ones have not been asked yet. */
export function errorsOf(step: Step, errors: SubmissionErrors): SubmissionErrors {
  return Object.fromEntries(Object.entries(errors).filter(([field]) => ASKED_AT[field as SubmissionField] === step));
}

/** The first step with something wrong, between two of them; null when they are all fine. */
export function firstWrongStep(errors: SubmissionErrors, from = 0, to: number = STEPS.length): number | null {
  const wrong = STEPS.slice(from, to).findIndex((step) => Object.keys(errorsOf(step, errors)).length > 0);
  return wrong === -1 ? null : from + wrong;
}

/** Each step has its address (#when), so the phone's own "back" goes to the question before. The first has none. */
export function hashOf(index: number): string {
  return index === 0 ? "" : `#${STEPS[index]}`;
}

export function stepAt(hash: string): number {
  return Math.max(0, STEPS.indexOf(hash.slice(1) as Step));
}
