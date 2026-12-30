// The contract between the importers (repository whats-around-me-data) and the app: what one imported event looks
// like. Importers build events of this shape; the app checks every batch with importBatchSchema before writing it.
// Changing a field is a new contract version: bump CONTRACT_VERSION and the package version together.

import { z } from "zod";

export const CONTRACT_VERSION = 1;

export const EVENT_CATEGORIES = [
  "music",
  "theatre",
  "film",
  "art",
  "fair",
  "food-festival",
  "celebration",
  "sport",
  "family",
  "other",
] as const;

/** Who the event suits best: from the source when it says so, otherwise estimated from the category. */
export const SUGGESTED_COMPANIES = ["solo", "couple", "friends", "family", "large-group", "everyone"] as const;

/** Whether people pay to get in: "partly-paid" = some parts of the event are paid ("Alcuni eventi a pagamento"). */
export const ADMISSION_KINDS = ["free", "paid", "partly-paid"] as const;

/** Languages an event's texts can be translated into (the original text is in the source's own language). */
export const TRANSLATION_LANGUAGES = ["en", "it"] as const;

/** A calendar day, local to the venue: "2026-12-08". */
const day = z.iso.date();
const text = (max: number) => z.string().trim().min(1).max(max);

export const eventImageSchema = z.object({
  url: z.url({ protocol: /^https$/ }),
  width: z.number().int().positive().nullable(),
  height: z.number().int().positive().nullable(),
  /** Author or owner, as the source writes it. */
  credit: text(300).nullable(),
  /** "CC BY-NC-SA 3.0". */
  licence: text(100).nullable(),
  licenceUrl: z.url().nullable(),
});

/** An event has at most five photos: `image` and these. */
export const MAX_MORE_IMAGES = 4;

/** Free or paid, as the source states it; never guessed. A source that only says "see the website" gives none. */
export const admissionSchema = z.object({
  kind: z.enum(ADMISSION_KINDS),
  /** The prices as the source writes them ("Intero € 10; ridotto € 8"); null when it gives none. */
  prices: text(500).nullable(),
});

/** The texts that change with the language. Missing fields fall back to the original ones. */
export const translatedTextsSchema = z.object({
  title: text(300).nullable(),
  description: text(4000).nullable(),
  url: z.url().nullable(),
  openingHours: text(300).nullable(),
});

export const importedEventSchema = z
  .object({
    /** The event's id at the source: stable across imports, so the same event is updated, not duplicated. */
    sourceId: text(200),
    /**
     * Same event in several places (e.g. Christmas markets across a valley): one event per place, all with the same
     * groupId, and the app shows only the place nearest to the visitor. Null for an event in one place.
     */
    groupId: text(200).nullable(),
    title: text(300),
    /** The source's own text, closed at the end of a sentence when it has to be cut. */
    description: text(4000).nullable(),
    category: z.enum(EVENT_CATEGORIES),
    firstDay: day,
    lastDay: day,
    /** The specific days it takes place, when the source lists them; empty = every day from first to last. */
    days: z.array(day).max(4000),
    openingHours: text(300).nullable(),
    venueName: text(300).nullable(),
    address: text(500).nullable(),
    latitude: z.number().min(-90).max(90),
    longitude: z.number().min(-180).max(180),
    /** Edition number when the source states it ("51ª Fiera…"). */
    edition: z.number().int().positive().nullable(),
    suggestedCompany: z.array(z.enum(SUGGESTED_COMPANIES)),
    image: eventImageSchema.nullable(),
    /** Since 1.2.0. Other photos of the same event, after `image`. Left out: there are none. */
    moreImages: z.array(eventImageSchema).max(MAX_MORE_IMAGES).optional(),
    /** Since 1.1.0. Left out or null: the source does not say. */
    admission: admissionSchema.nullable().optional(),
    /** The event's own page at the source. */
    url: z.url(),
    translations: z.partialRecord(z.enum(TRANSLATION_LANGUAGES), translatedTextsSchema),
  })
  .refine((event) => event.firstDay <= event.lastDay, { message: "firstDay is after lastDay", path: ["lastDay"] });

/** Machine name of a source: "emilia-romagna-tourism". Used in ids, logs and alerts. */
export const sourceNameSchema = z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/).max(60);

/** Everything one importer found in one run: the app replaces that source's events with these. */
export const importBatchSchema = z.object({
  contractVersion: z.literal(CONTRACT_VERSION),
  source: sourceNameSchema,
  events: z.array(importedEventSchema).max(20_000),
});

export type EventCategory = (typeof EVENT_CATEGORIES)[number];
export type SuggestedCompany = (typeof SUGGESTED_COMPANIES)[number];
export type TranslationLanguage = (typeof TRANSLATION_LANGUAGES)[number];
export type AdmissionKind = (typeof ADMISSION_KINDS)[number];
export type Admission = z.infer<typeof admissionSchema>;
export type EventImage = z.infer<typeof eventImageSchema>;
export type TranslatedTexts = z.infer<typeof translatedTextsSchema>;
export type ImportedEvent = z.infer<typeof importedEventSchema>;
export type ImportBatch = z.infer<typeof importBatchSchema>;

/** What the app answers to an import. */
export interface ImportResult {
  status: "ok" | "suspicious" | "rejected";
  received: number;
  /** New events, written. */
  added: number;
  /** Known events whose data changed, rewritten. */
  updated: number;
  /** Known events identical to the stored ones: not written at all. */
  unchanged: number;
  /** Stored events the source no longer has, deleted. */
  removed: number;
  /** Why the batch was rejected or flagged; null when all went well. */
  message: string | null;
}

/** One importer run as the app logged it. */
export interface ImportRunSummary {
  source: string;
  startedAt: Date;
  status: "ok" | "suspicious" | "rejected" | "failed";
  received: number;
  message: string | null;
}

/**
 * What the app offers to the importers' Worker through the service binding (a Worker-to-Worker call inside
 * Cloudflare). The app's EventImport entrypoint implements it; the importers call it as env.APP.
 */
export interface EventImportApi {
  /** Everything one importer found in one run. The app checks it against importBatchSchema. */
  save(batch: ImportBatch): Promise<ImportResult>;
  /** The importer could not read its source even after retrying. */
  reportFailure(source: string, message: string): Promise<void>;
  /** The latest run of every source that ever ran. */
  latestRuns(): Promise<ImportRunSummary[]>;
}

