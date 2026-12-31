import { z } from "zod";

import { MAX_REVIEW_PHOTOS, MAX_REVIEW_TEXT, STARS, type ReviewField, type Stars } from "../../models/event-review";
import { readChosenPictures, type ChosenPicture } from "../pictures/chosen-pictures";

export interface ReviewInput {
  stars: Stars;
  text: string | null;
  photos: ChosenPicture[];
}

/** Links, emails and phone numbers: a review with one is advertising, or somebody's private data. */
const CONTACTS = /https?:|www\.|\S+@\S+\.\S+|(?:\+|00)?\d(?:[\s./-]?\d){7,}/i;
const withoutContacts = (text: string) => !CONTACTS.test(text);

const schema = z.object({
  stars: z
    .string()
    .transform(Number)
    .refine((value): value is Stars => (STARS as readonly number[]).includes(value)),
  text: z.string().trim().max(MAX_REVIEW_TEXT).refine(withoutContacts),
});

export async function parseReview(form: FormData): Promise<{ ok: true; review: ReviewInput } | { ok: false; errors: ReviewField[] }> {
  const photos = await readChosenPictures(form, MAX_REVIEW_PHOTOS);
  const parsed = schema.safeParse(Object.fromEntries(Object.keys(schema.shape).map((name) => [name, String(form.get(name) ?? "")])));
  const errors = new Set(parsed.error?.issues.map((issue) => issue.path[0] as ReviewField));
  if (photos === "unreadable") errors.add("photos");
  if (!parsed.success || photos === "unreadable") return { ok: false, errors: [...errors] };
  return { ok: true, review: { ...parsed.data, text: parsed.data.text || null, photos } };
}
