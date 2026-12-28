import { z } from "zod";

import { isDay } from "../../models/day-range";
import { ADMISSION_KINDS } from "whats-around-me-event-contract";

import { storedSourcePicture } from "../../models/source-picture";
import { EVENT_CATEGORIES, SUGGESTED_COMPANIES, type Event } from "../../models/event";

const day = z.string().refine(isDay);
const text = (max: number) => z.string().max(max);
const webUrl = z.url({ protocol: /^https?$/ }).max(2000);

/**
 * The event as the browser sends it when saving. The copy is stored and shown back to that user only,
 * and its title ends up in their reminder email: so every field is checked and capped before it is kept.
 */
const eventSchema = z.object({
  id: text(200).regex(/^[a-z0-9-]+:.+$/),
  title: text(300).min(1),
  description: text(4000).nullable(),
  category: z.enum(EVENT_CATEGORIES),
  firstDay: day,
  lastDay: day,
  days: z.array(day).max(400),
  openingHours: text(300).nullable(),
  venueName: text(300).nullable(),
  address: text(500).nullable(),
  edition: z.number().int().positive().nullable(),
  suggestedCompany: z.array(z.enum(SUGGESTED_COMPANIES)).max(SUGGESTED_COMPANIES.length),
  image: z
    .object({
      // A picture kept by this app: an organiser's (see pictureUrl), a source's (source-picture.ts) or one of our
      // illustrative images. A source's own address, from an old page, is accepted but replaced when read (savedCover).
      url: z.union([z.url({ protocol: /^https$/ }).max(2000), text(200).regex(/^\/event-pictures\/[\w-]+\/[\w-]+\.jpg$/), text(200).refine((path) => storedSourcePicture(path) !== null), text(200).regex(/^\/illustrations\/[a-z-]+\/[a-z0-9-]+\.webp$/)]),
      width: z.number().int().positive().max(20_000).nullable(),
      height: z.number().int().positive().max(20_000).nullable(),
      credit: text(500).nullable(),
      licence: text(100).nullable(),
      licenceUrl: webUrl.nullable(),
      illustrative: z.boolean().optional(),
    })
    .nullable(),
  admission: z.object({ kind: z.enum(ADMISSION_KINDS), prices: text(500).nullable() }).nullable().optional(),
  source: z.object({ provider: text(50), url: webUrl }),
  organiser: z.object({ name: text(100).min(1), link: webUrl.nullable(), poster: z.boolean() }).nullable().optional(),
  adultsOnly: z.boolean().optional(),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
});

export type SaveRequest = { event: Event; day: string };

/** Reads the "save" form: the event (JSON) and the day the user plans to go. Null when anything is off. */
export function parseSaveRequest(form: FormData): SaveRequest | null {
  try {
    const event = eventSchema.parse(JSON.parse(String(form.get("event") ?? "")));
    const chosenDay = day.parse(form.get("day"));
    if (chosenDay < event.firstDay || chosenDay > event.lastDay) return null;
    return { event, day: chosenDay };
  } catch {
    return null;
  }
}
