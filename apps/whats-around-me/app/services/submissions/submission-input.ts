import { z } from "zod";

import { addDays, isDay, MAX_RANGE_DAYS } from "../../models/day-range";
import { capitalised } from "../../models/capitalised";
import { EVENT_CATEGORIES } from "../../models/event";
import type { DraftDetails } from "../../models/event-submission";

/** The fields that can be wrong; each has its own message (i18n: organiser.errors). */
export type SubmissionField = "title" | "description" | "category" | "firstDay" | "lastDay" | "address" | "link" | "organiserName" | "contact" | "phone" | "rights";
export type SubmissionErrors = Partial<Record<SubmissionField, true>>;

export type ParsedSubmission = { ok: true; details: DraftDetails } | { ok: false; errors: SubmissionErrors };

/** One line: a title with line breaks would also break the subject of the emails. */
const line = (max: number, min = 0) =>
  z
    .string()
    .transform((text) => text.replace(/\s+/g, " ").trim())
    .pipe(z.string().min(min).max(max));
const orNull = (text: string) => text || null;
const time = z.union([z.literal(""), z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/)]);
const coordinate = (limit: number) => z.string().min(1).transform(Number).pipe(z.number().min(-limit).max(limit));

/** People write "www.example.com": completed with https before it is checked. */
const link = line(2000)
  .transform((text) => (text === "" || /^https?:\/\//i.test(text) ? text : `https://${text}`))
  .pipe(z.union([z.literal(""), z.url({ protocol: /^https?$/, hostname: z.regexes.domain })]));

const formSchema = z.object({
  title: line(150, 3).transform(capitalised),
  description: z.string().trim().max(4000).transform(capitalised),
  category: z.enum(EVENT_CATEGORIES),
  firstDay: z.string().refine(isDay),
  lastDay: z.union([z.literal(""), z.string().refine(isDay)]),
  startTime: time,
  endTime: time,
  venueName: line(150).transform(capitalised),
  address: line(300, 1),
  latitude: coordinate(90),
  longitude: coordinate(180),
  admission: z.enum(["", "free", "paid"]),
  prices: line(200),
  link,
  organiserName: line(100, 2),
  contact: line(200).pipe(z.email()),
  /** Digits, spaces and the usual signs: "+41 79 123 45 67", "(02) 1234-567". */
  phone: line(30).pipe(z.union([z.literal(""), z.string().regex(/^\+?[\d\s()./-]{6,}$/)])),
  adultsOnly: z.enum(["", "on"]),
  rights: z.literal("on"),
});
type FormField = keyof z.infer<typeof formSchema>;

/** Where to show the error of a hidden or secondary field. */
const SHOWN_AT: Partial<Record<FormField, SubmissionField>> = {
  latitude: "address",
  longitude: "address",
  venueName: "address",
  startTime: "firstDay",
  endTime: "firstDay",
  admission: "description",
  prices: "description",
  adultsOnly: "description",
};

/** Reads the form. `today` is the author's: an event can start before today only when it is still running. */
export function parseSubmission(form: FormData, today: string): ParsedSubmission {
  const fields = Object.fromEntries(Object.keys(formSchema.shape).map((name) => [name, String(form.get(name) ?? "")])) as Record<FormField, string>;
  const parsed = formSchema.safeParse(fields);
  const errors: SubmissionErrors = {};
  for (const issue of parsed.error?.issues ?? []) {
    const field = issue.path[0] as FormField;
    errors[SHOWN_AT[field] ?? (field as SubmissionField)] = true;
  }
  if (fields.description.trim() === "") errors.description = true;
  const firstDay = fields.firstDay;
  const lastDay = fields.lastDay || firstDay;
  if (isDay(firstDay) && isDay(lastDay)) {
    if (lastDay < firstDay || lastDay > addDays(firstDay, MAX_RANGE_DAYS)) errors.lastDay = true;
    else if (lastDay < today) errors.firstDay = true;
  }
  if (!parsed.success || Object.keys(errors).length > 0) return { ok: false, errors };

  const { rights: _rights, admission, prices, adultsOnly, ...values } = parsed.data;
  return {
    ok: true,
    details: {
      ...values,
      lastDay,
      description: orNull(values.description),
      startTime: orNull(values.startTime),
      // An end without a start says nothing.
      endTime: values.startTime ? orNull(values.endTime) : null,
      venueName: orNull(values.venueName),
      admission: admission === "" ? null : { kind: admission, prices: admission === "paid" ? orNull(prices) : null },
      link: orNull(values.link),
      phone: orNull(values.phone),
      adultsOnly: adultsOnly === "on",
    },
  };
}
