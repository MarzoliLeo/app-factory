// An event half written, as the form holds it: kept in the browser until it is sent.

import type { EventCategory } from "./event";
import type { SubmissionDetails } from "./event-submission";

/** What the form holds now, as it would be sent. */
export interface WrittenForm {
  fields: Record<string, string>;
  /** The files chosen, the cover first. */
  files: File[];
  /** All the pictures: also those already on the server, when editing. */
  pictures: number;
}

export interface SubmissionDraft extends WrittenForm {
  /** The account it belongs to: on a shared computer nobody finds somebody else's. */
  owner: string;
  /** Where to go on from (STEPS). */
  step: number;
  savedAt: number;
}

export const EMPTY_FORM: WrittenForm = { fields: {}, files: [], pictures: 0 };

/** Not kept: the declaration is about what is sent, so it is made when sending. */
const NEVER_KEPT = ["rights"];

export function readForm(form: FormData): WrittenForm {
  const fields: Record<string, string> = {};
  for (const [name, value] of form) if (typeof value === "string" && !NEVER_KEPT.includes(name) && name !== "pictureOrder") fields[name] = value;
  const files = form.getAll("picture").filter((file): file is File => file instanceof File && file.size > 0);
  return { fields, files, pictures: form.getAll("pictureOrder").length };
}

/** The fields of a draft as the ones of an event, to fill the form again. What is missing was not written yet. */
export function detailsOf({ fields }: WrittenForm): Partial<SubmissionDetails> {
  const { latitude, longitude, admission } = fields;
  return {
    title: fields.title,
    category: (fields.category as EventCategory) || undefined,
    firstDay: fields.firstDay || undefined,
    lastDay: fields.lastDay || undefined,
    startTime: fields.startTime || null,
    endTime: fields.endTime || null,
    address: fields.address,
    venueName: fields.venueName || null,
    ...(latitude && longitude ? { latitude: Number(latitude), longitude: Number(longitude) } : {}),
    description: fields.description || null,
    admission: admission === "free" || admission === "paid" ? { kind: admission, prices: fields.prices || null } : null,
    link: fields.link || null,
    adultsOnly: fields.adultsOnly === "on",
  };
}
