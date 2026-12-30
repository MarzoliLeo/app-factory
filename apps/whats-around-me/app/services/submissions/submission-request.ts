import type { Locale } from "../../i18n/messages";
import { MAX_PICTURES, NEW_PICTURE } from "../../models/event-submission";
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

/** Room for the texts beside the pictures. */
const MAX_REQUEST_BYTES = MAX_PICTURES * MAX_PICTURE_BYTES + 100_000;

/** Reads what the form sent. Oversized requests are refused before they are read. */
export async function readDraft(request: Request, today: string, locale: Locale): Promise<Draft | SubmissionProblem> {
  if (Number(request.headers.get("Content-Length") ?? 0) > MAX_REQUEST_BYTES) return { errors: {}, picture: "unreadable" };
  const form = await request.formData();
  const parsed = parseSubmission(form, today);
  const pictures = await readPictures(form);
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

/**
 * "picture" is each file and "pictureOrder" the whole list, the cover first: NEW_PICTURE for the next file, otherwise the
 * key of a picture already sent.
 */
async function readPictures(form: FormData): Promise<Draft["pictures"] | "unreadable"> {
  const files = form.getAll("picture").filter((file): file is File => file instanceof File && file.size > 0);
  const pictures: (Jpeg | string)[] = [];
  for (const entry of form.getAll("pictureOrder").slice(0, MAX_PICTURES).map(String)) {
    if (entry !== NEW_PICTURE) {
      pictures.push(entry);
      continue;
    }
    const file = files.shift();
    const jpeg = file && readJpeg(new Uint8Array(await file.arrayBuffer()));
    if (!jpeg) return "unreadable";
    pictures.push(jpeg);
  }
  return pictures;
}
