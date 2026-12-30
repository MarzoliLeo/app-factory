import { z } from "zod";

import { MAX_AUTHOR_NAME, MAX_REVIEW_TEXT, STARS, type ReviewField, type Stars } from "../../models/event-review";

export interface ReviewInput {
  stars: Stars;
  text: string | null;
  authorName: string;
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
  authorName: z
    .string()
    .transform((name) => name.replace(/\s+/g, " ").trim())
    .pipe(z.string().min(2).max(MAX_AUTHOR_NAME).refine(withoutContacts)),
});

export function parseReview(form: FormData): { ok: true; review: ReviewInput } | { ok: false; errors: ReviewField[] } {
  const parsed = schema.safeParse(Object.fromEntries(Object.keys(schema.shape).map((name) => [name, String(form.get(name) ?? "")])));
  if (!parsed.success) return { ok: false, errors: [...new Set(parsed.error.issues.map((issue) => issue.path[0] as ReviewField))] };
  return { ok: true, review: { ...parsed.data, text: parsed.data.text || null } };
}
