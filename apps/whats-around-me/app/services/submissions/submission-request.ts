import type { Locale } from "../../i18n/messages";
import { MAX_PICTURES } from "../../models/event-submission";
import type { Draft, SendResult } from "./event-submissions";
import { isTooHeavy, readChosenPictures } from "../pictures/chosen-pictures";
import { parseSubmission, type SubmissionErrors } from "./submission-input";

/** Why the event was not sent, for the form to show. */
export interface SubmissionProblem {
  errors: SubmissionErrors;
  picture?: "unreadable";
  tooManyWaiting?: true;
  monthlyLimit?: true;
  /** It did not reach the server, or the server failed: the code of the report. Only the browser says this. */
  notSent?: string;
}

/** Reads what the form sent. Oversized requests are refused before they are read. */
export async function readDraft(request: Request, today: string, locale: Locale): Promise<Draft | SubmissionProblem> {
  if (isTooHeavy(request, MAX_PICTURES)) return { errors: {}, picture: "unreadable" };
  const form = await request.formData();
  const parsed = parseSubmission(form, today);
  const pictures = await readChosenPictures(form, MAX_PICTURES);
  if (!parsed.ok || pictures === "unreadable") {
    return { errors: parsed.ok ? {} : parsed.errors, ...(pictures === "unreadable" ? { picture: pictures } : {}) };
  }
  return { details: parsed.details, pictures, locale, feature: form.get("feature") === "on" };
}

/** Turns the answer of EventSubmissions into what the form shows; null when it was sent. */
export function problemOf(result: Exclude<SendResult, "notFound">): SubmissionProblem | null {
  if (result === "tooManyWaiting") return { errors: {}, tooManyWaiting: true };
  if (result === "monthlyLimit") return { errors: {}, monthlyLimit: true };
  return null;
}
