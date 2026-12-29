import type { Locale } from "../../i18n/messages";
import type { Draft, SendResult } from "./event-submissions";
import { MAX_PICTURE_BYTES, readJpeg, type Jpeg } from "./jpeg";
import { parseSubmission, type SubmissionErrors } from "./submission-input";

/** Why the event was not sent, for the form to show. */
export interface SubmissionProblem {
  errors: SubmissionErrors;
  picture?: "unreadable";
  tooManyWaiting?: true;
  monthlyLimit?: true;
}

/** Room for the texts beside the picture. */
const MAX_REQUEST_BYTES = MAX_PICTURE_BYTES + 100_000;

/** Reads what the form sent. Oversized requests are refused before they are read. */
export async function readDraft(request: Request, today: string, locale: Locale): Promise<Draft | SubmissionProblem> {
  if (Number(request.headers.get("Content-Length") ?? 0) > MAX_REQUEST_BYTES) return { errors: {}, picture: "unreadable" };
  const form = await request.formData();
  const parsed = parseSubmission(form, today);
  const picture = await readPicture(form);
  if (!parsed.ok || picture === "unreadable") {
    return { errors: parsed.ok ? {} : parsed.errors, ...(picture === "unreadable" ? { picture } : {}) };
  }
  return { details: parsed.details, picture, locale, feature: form.get("feature") === "on" };
}

/** Turns the answer of EventSubmissions into what the form shows; null when it was sent. */
export function problemOf(result: Exclude<SendResult, "notFound">): SubmissionProblem | null {
  if (result === "tooManyWaiting") return { errors: {}, tooManyWaiting: true };
  if (result === "monthlyLimit") return { errors: {}, monthlyLimit: true };
  return null;
}

async function readPicture(form: FormData): Promise<Jpeg | "keep" | "unreadable" | null> {
  const file = form.get("picture");
  if (file instanceof File && file.size > 0) return readJpeg(new Uint8Array(await file.arrayBuffer())) ?? "unreadable";
  return form.get("keepPicture") === "1" ? "keep" : null;
}
