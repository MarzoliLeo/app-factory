// Database tables (Cloudflare D1, i.e. SQLite), described with Drizzle.
// Migrations in /migrations are generated from this file with `pnpm db:generate`: never edit them by hand.
//
// The four account tables follow the shape Better Auth expects (https://better-auth.com/docs/concepts/database).
// Passwords never live in "user": Better Auth stores only their hash, in "account".

import { sql } from "drizzle-orm";
import { foreignKey, index, uniqueIndex, integer, primaryKey, real, sqliteTable, text, type AnySQLiteColumn } from "drizzle-orm/sqlite-core";
import type { Admission, EventImage, SuggestedCompany, TranslatedTexts, TranslationLanguage } from "whats-around-me-event-contract";

import { SOURCE_AREAS } from "../../models/data-source";
import type { Event, EventOrganiser } from "../../models/event";
import type { SubmissionDetails, SubmissionPicture } from "../../models/event-submission";
import type { PaymentKind } from "../../models/payment-record";
import type { SubscriptionStatus } from "../../models/subscription";

const timestamps = {
  createdAt: integer("created_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
  updatedAt: integer("updated_at", { mode: "timestamp_ms" })
    .notNull()
    .default(sql`(unixepoch() * 1000)`),
};

/** A registered person. The profile is anonymous: only the email, no real name. */
export const user = sqliteTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: integer("email_verified", { mode: "boolean" }).notNull().default(false),
  image: text("image"),
  /** Two-step verification on (see twoFactor): signing in with the password also asks for a code from an app. */
  twoFactorEnabled: integer("two_factor_enabled", { mode: "boolean" }).default(false),
  /** YYYY-MM-DD, given the first time they open an event for adults; null until then (services/auth/age-check.ts). */
  birthDate: text("birth_date"),
  ...timestamps,
});

/** A signed-in device. Lasts a year and is renewed while used, so people never have to log in again. */
export const session = sqliteTable(
  "session",
  {
    id: text("id").primaryKey(),
    token: text("token").notNull().unique(),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    ipAddress: text("ip_address"),
    userAgent: text("user_agent"),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    ...timestamps,
  },
  (table) => [index("session_user_id_idx").on(table.userId)],
);

/** How a user signs in. For email and password: providerId "credential" and the password hash. */
export const account = sqliteTable(
  "account",
  {
    id: text("id").primaryKey(),
    accountId: text("account_id").notNull(),
    providerId: text("provider_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    accessToken: text("access_token"),
    refreshToken: text("refresh_token"),
    idToken: text("id_token"),
    accessTokenExpiresAt: integer("access_token_expires_at", { mode: "timestamp_ms" }),
    refreshTokenExpiresAt: integer("refresh_token_expires_at", { mode: "timestamp_ms" }),
    scope: text("scope"),
    password: text("password"),
    ...timestamps,
  },
  (table) => [index("account_user_id_idx").on(table.userId)],
);

/** Short-lived codes, e.g. for email verification and password reset. */
export const verification = sqliteTable(
  "verification",
  {
    id: text("id").primaryKey(),
    identifier: text("identifier").notNull(),
    value: text("value").notNull(),
    expiresAt: integer("expires_at", { mode: "timestamp_ms" }).notNull(),
    ...timestamps,
  },
  (table) => [index("verification_identifier_idx").on(table.identifier)],
);

/** Counters that limit repeated attempts (sign-in, sign-up) per IP address. */
/**
 * Two-step verification (Better Auth's twoFactor plugin): the secret of the authenticator app and the backup codes,
 * both encrypted by Better Auth with BETTER_AUTH_SECRET. "verified" is false until the first code proves the app works.
 */
export const twoFactor = sqliteTable(
  "two_factor",
  {
    id: text("id").primaryKey(),
    secret: text("secret").notNull(),
    backupCodes: text("backup_codes").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    verified: integer("verified", { mode: "boolean" }).default(true),
    /** Wrong codes in a row: after too many the account waits until lockedUntil. */
    failedVerificationCount: integer("failed_verification_count").default(0),
    lockedUntil: integer("locked_until", { mode: "timestamp_ms" }),
  },
  (table) => [index("two_factor_secret_idx").on(table.secret), index("two_factor_user_id_idx").on(table.userId)],
);

export const rateLimit = sqliteTable("rate_limit", {
  id: text("id").primaryKey(),
  key: text("key").notNull().unique(),
  count: integer("count").notNull(),
  lastRequest: integer("last_request").notNull(),
});

/**
 * An event a user saved, with the day they plan to go. The event itself is a copy taken when saving
 * (sources are read live and can change or drop it): the saved list never depends on them.
 */
export const savedEvent = sqliteTable(
  "saved_event",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** "<provider>:<id at the provider>", as in models/event.ts. */
    eventId: text("event_id").notNull(),
    /** The day the user plans to go, YYYY-MM-DD. */
    day: text("day").notNull(),
    event: text("event", { mode: "json" }).$type<Event>().notNull(),
    /** What its reviews are about (models/event-review.ts), worked out while the event was still in the search. */
    reviewSubject: text("review_subject"),
  },
  (table) => [primaryKey({ columns: [table.userId, table.eventId] })],
);

/** An email reminder for a saved event. The row exists only while the reminder is waiting to be sent. */
export const reminder = sqliteTable(
  "reminder",
  {
    userId: text("user_id").notNull(),
    eventId: text("event_id").notNull(),
    /** The moment the email goes out: the day and hour the person chose (models/reminder-time.ts), in their time zone. */
    sendAt: integer("send_at", { mode: "timestamp_ms" }).notNull(),
    /** The user's time zone when turning the reminder on ("Europe/Rome"): for "today" or "tomorrow" in the email. */
    timeZone: text("time_zone").notNull(),
    /** Language of the email: the one the user had when turning the reminder on. */
    locale: text("locale", { enum: ["en", "it"] }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.eventId] }),
    foreignKey({ columns: [table.userId, table.eventId], foreignColumns: [savedEvent.userId, savedEvent.eventId] }).onDelete(
      "cascade",
    ),
    index("reminder_send_at_idx").on(table.sendAt),
  ],
);

/**
 * Events written by the importers (repository whats-around-me-data), one row per event and place.
 * Searches read only from here: a box of coordinates around the place, then the chosen days.
 */
export const event = sqliteTable(
  "event",
  {
    /** "<source>:<id at the source>", stable across imports. */
    id: text("id").primaryKey(),
    source: text("source").notNull(),
    /** Same event in several places: the search keeps only the nearest of a group. */
    groupId: text("group_id"),
    title: text("title").notNull(),
    description: text("description"),
    category: text("category").notNull(),
    firstDay: text("first_day").notNull(),
    lastDay: text("last_day").notNull(),
    /** Specific days (YYYY-MM-DD); empty = every day from first to last. */
    days: text("days", { mode: "json" }).$type<string[]>().notNull(),
    openingHours: text("opening_hours"),
    venueName: text("venue_name"),
    address: text("address"),
    latitude: real("latitude").notNull(),
    longitude: real("longitude").notNull(),
    edition: integer("edition"),
    suggestedCompany: text("suggested_company", { mode: "json" }).$type<SuggestedCompany[]>().notNull(),
    /** The event's own picture. A source's is shown only when we keep a copy of it (models/event-cover.ts). */
    image: text("image", { mode: "json" }).$type<EventImage | null>(),
    /** Its other photos (contract 1.2), shown only with the event open. */
    moreImages: text("more_images", { mode: "json" }).$type<EventImage[]>().notNull().default([]),
    /** Our illustrative image, "<type>/<name>" (models/illustration.ts); null until IllustrationAssigner gives one. */
    illustration: text("illustration"),
    /** Free or paid, as the source states it (contract 1.1); null when it does not say. */
    admission: text("admission", { mode: "json" }).$type<Admission | null>(),
    /** Who published it, for the events that come from people and not from a source (event_submission). */
    organiser: text("organiser", { mode: "json" }).$type<EventOrganiser | null>(),
    /** For adults only: who may not see it gets it without details (models/adults-only.ts). */
    adultsOnly: integer("adults_only", { mode: "boolean" }).notNull().default(false),
    url: text("url").notNull(),
    translations: text("translations", { mode: "json" }).$type<Partial<Record<TranslationLanguage, TranslatedTexts>>>().notNull(),
    /** SHA-256 of the event as imported: the next import rewrites the row only if this changes. */
    contentHash: text("content_hash").notNull(),
    /**
     * Another source publishes the same event, better: the search shows only that one (see duplicate-finder.ts).
     * When that one is deleted this goes back to null by itself, and the event is shown again.
     */
    duplicateOf: text("duplicate_of").references((): AnySQLiteColumn => event.id, { onDelete: "set null" }),
  },
  (table) => [
    index("event_position_idx").on(table.latitude, table.longitude),
    index("event_source_idx").on(table.source),
    index("event_last_day_idx").on(table.lastDay),
    // Only the hidden events: with all of them in it, SQLite would pick this index for the searches ("duplicate_of
    // is null" is nearly every row) instead of the one on the position.
    index("event_duplicate_of_idx").on(table.duplicateOf).where(sql`${table.duplicateOf} is not null`),
  ],
);

/**
 * An event a person publishes themselves (models/event-submission.ts). It is only a request: the search never reads
 * this table. When the reviewer approves it, a copy goes to "event" as "organiser:<id>" (services/submissions).
 */
export const eventSubmission = sqliteTable(
  "event_submission",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    status: text("status", { enum: ["pending", "approved", "rejected"] }).notNull(),
    details: text("details", { mode: "json" }).$type<SubmissionDetails>().notNull(),
    picture: text("picture", { mode: "json" }).$type<SubmissionPicture | null>(),
    publishedPicture: text("published_picture", { mode: "json" }).$type<SubmissionPicture | null>(),
    /** At most MAX_PICTURES; the first is the cover. */
    pictures: text("pictures", { mode: "json" }).$type<SubmissionPicture[]>().notNull().default([]),
    /** Those of the version online. */
    publishedPictures: text("published_pictures", { mode: "json" }).$type<SubmissionPicture[]>().notNull().default([]),
    publishedAt: integer("published_at", { mode: "timestamp_ms" }),
    /** Copied from the details, to delete old submissions. */
    lastDay: text("last_day").notNull(),
    rejectionReason: text("rejection_reason"),
    /** Language of the emails about it. */
    locale: text("locale", { enum: ["en", "it"] }).notNull(),
    /**
     * When it was last sent. Sending requires accepting to have the rights on text and picture, so this is also when
     * they were accepted. The reviewer approves exactly the version sent at this moment.
     */
    submittedAt: integer("submitted_at", { mode: "timestamp_ms" }).notNull(),
    /** When it was sent the first time: the plan's events per month. 0 for those sent before 2026-12-29. */
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull().default(sql`0`),
    /** How many times people opened and saved it, for its author (EngagementRepository). Nothing about who. */
    opened: integer("opened").notNull().default(0),
    saved: integer("saved").notNull().default(0),
  },
  (table) => [index("event_submission_user_id_idx").on(table.userId), index("event_submission_status_idx").on(table.status, table.submittedAt)],
);

/**
 * Who has, or had, Pro: our copy of what Stripe says (services/billing/billing.ts), one row per person. Cards, billing
 * addresses and invoices are only in Stripe.
 */
export const subscription = sqliteTable(
  "subscription",
  {
    userId: text("user_id")
      .primaryKey()
      .references(() => user.id, { onDelete: "cascade" }),
    /** The person in Stripe ("cus_…"). */
    customerId: text("customer_id").notNull().unique(),
    status: text("status").$type<SubscriptionStatus>(),
    periodEndsAt: integer("period_ends_at", { mode: "timestamp_ms" }),
    endsAt: integer("ends_at", { mode: "timestamp_ms" }),
    trialUsed: integer("trial_used", { mode: "boolean" }).notNull().default(false),
    /** When the email about the end of the trial went out. */
    trialNoticeAt: integer("trial_notice_at", { mode: "timestamp_ms" }),
    /** For that email: language and time zone when subscribing. */
    locale: text("locale", { enum: ["en", "it"] }).notNull(),
    timeZone: text("time_zone").notNull(),
  },
  (table) => [index("subscription_period_ends_at_idx").on(table.periodEndsAt)],
);

/**
 * Each time someone accepted the terms and confirmed to have read the privacy page, which paying asks for
 * (services/legal). Rows are never changed, and stay when the account goes: they are a proof.
 */
export const legalAcceptance = sqliteTable(
  "legal_acceptance",
  {
    userId: text("user_id").notNull(),
    acceptedAt: integer("accepted_at", { mode: "timestamp_ms" }).notNull(),
    /** LEGAL_VERSION of that moment: the words are in git, at that day. */
    version: text("version").notNull(),
    /** The language they read them in. */
    locale: text("locale", { enum: ["en", "it"] }).notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.acceptedAt] })],
);

/**
 * The register of payments: a line for each trial, payment, failure, refund and cancellation Stripe tells us about
 * (services/billing/payment-log.ts). Lines are only added, and stay when the account goes: they are accounting documents.
 */
export const paymentRecord = sqliteTable(
  "payment_record",
  {
    /** Stripe's id of the message ("evt_…"). */
    id: text("id").primaryKey(),
    happenedAt: integer("happened_at", { mode: "timestamp_ms" }).notNull(),
    kind: text("kind").$type<PaymentKind>().notNull(),
    /** Null when Stripe does not say whose it was. */
    userId: text("user_id"),
    customerId: text("customer_id"),
    /** Number of the receipt, or Stripe's id of the subscription, refund or dispute. */
    reference: text("reference").notNull(),
    /** In cents. */
    amount: integer("amount"),
    currency: text("currency"),
    /** False for the pretend payments of a Sandbox. */
    live: integer("live", { mode: "boolean" }).notNull(),
  },
  (table) => [index("payment_record_customer_id_idx").on(table.customerId), index("payment_record_happened_at_idx").on(table.happenedAt)],
);

/** Who used the promotional code, once per person, and until when they have Pro (services/promotions). Never the code. */
export const promoRedemption = sqliteTable("promo_redemption", {
  userId: text("user_id")
    .primaryKey()
    .references(() => user.id, { onDelete: "cascade" }),
  redeemedAt: integer("redeemed_at", { mode: "timestamp_ms" }).notNull(),
  until: integer("until", { mode: "timestamp_ms" }).notNull(),
});

/**
 * The places someone with an account searched in the last hours, to apply their plan (PlaceAllowance). Old rows go at
 * the next search and in the daily cleanup.
 */
export const searchedPlace = sqliteTable(
  "searched_place",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    searchedAt: integer("searched_at", { mode: "timestamp_ms" }).notNull(),
    name: text("name").notNull(),
    latitude: real("latitude").notNull(),
    longitude: real("longitude").notNull(),
  },
  (table) => [primaryKey({ columns: [table.userId, table.searchedAt] })],
);

/**
 * Events their organisers put on top (services/featured). The row stays until `until` also when the event is deleted:
 * it is one of the month's, used.
 */
export const featuredEvent = sqliteTable(
  "featured_event",
  {
    submissionId: text("submission_id").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    featuredAt: integer("featured_at", { mode: "timestamp_ms" }).notNull(),
    until: integer("until", { mode: "timestamp_ms" }).notNull(),
  },
  (table) => [primaryKey({ columns: [table.submissionId, table.featuredAt] }), index("featured_event_until_idx").on(table.until), index("featured_event_user_id_idx").on(table.userId)],
);

/** One row per importer run: what happened, so failures, suspicious drops and stale sources can raise alerts. */
export const importRun = sqliteTable(
  "import_run",
  {
    id: integer("id").primaryKey({ autoIncrement: true }),
    source: text("source").notNull(),
    startedAt: integer("started_at", { mode: "timestamp_ms" }).notNull(),
    finishedAt: integer("finished_at", { mode: "timestamp_ms" }).notNull(),
    /** ok; suspicious (far fewer events than before: nothing removed); rejected (invalid data); failed (importer error). */
    status: text("status", { enum: ["ok", "suspicious", "rejected", "failed"] }).notNull(),
    received: integer("received").notNull(),
    added: integer("added").notNull(),
    updated: integer("updated").notNull(),
    unchanged: integer("unchanged").notNull(),
    removed: integer("removed").notNull(),
    message: text("message"),
  },
  (table) => [index("import_run_source_idx").on(table.source, table.startedAt)],
);

/**
 * What people do with the events of each source: one row per source and day (UTC), totals only, nothing about who.
 * Written by EngagementRepository, read by the comparison between sources; kept 13 months (DatabaseCleanup).
 */
export const sourceEngagement = sqliteTable(
  "source_engagement",
  {
    source: text("source").notNull(),
    day: text("day").notNull(),
    opened: integer("opened").notNull(),
    saved: integer("saved").notNull(),
    /** Went to the event's page at the source. */
    website: integer("website").notNull(),
    directions: integer("directions").notNull(),
  },
  (table) => [primaryKey({ columns: [table.source, table.day] })],
);

/**
 * How much of each area the app covered on each day (UTC): the progress over the months, which the other tables cannot
 * tell because past events are deleted. Written once a day by CoverageRecorder, read by the page /admin/sources; kept
 * for good, one row a day per area. How many towns an area has is in services/sources/towns.json.
 */
export const areaCoverage = sqliteTable(
  "area_coverage",
  {
    area: text("area", { enum: SOURCE_AREAS }).notNull(),
    day: text("day").notNull(),
    /** Towns with at least one event to come. */
    coveredTowns: integer("covered_towns").notNull(),
    /** Events to come, without the double ones. */
    events: integer("events").notNull(),
  },
  (table) => [primaryKey({ columns: [table.area, table.day] })],
);

/**
 * Work on the data that only a person can do for now: a page closed to programs, a legal text to understand. One row
 * per task, written so that whoever reads it (Leo today, an agent one day) knows why, when and exactly what to do.
 * The app itself never reads it: `pnpm manual-tasks` lists it.
 */
export const manualTask = sqliteTable("manual_task", {
  id: text("id").primaryKey(),
  title: text("title").notNull(),
  /** Why a program does not do it. An agent must respect this too. */
  reason: text("reason").notNull(),
  /** What to do, step by step. */
  steps: text("steps").notNull(),
  /** How to know it was done well. */
  doneWhen: text("done_when").notNull(),
  /** Null for something to do once. */
  repeatEveryDays: integer("repeat_every_days"),
  /** YYYY-MM-DD; null before the first time. */
  lastDoneOn: text("last_done_on"),
  /** YYYY-MM-DD; null when there is nothing left to do. */
  nextDueOn: text("next_due_on"),
});

/**
 * What each source lets us do with its data: one row per licence (the Comuni on Municipium share one). It is the
 * place to look before using a source, and what an agent or a scheduled check reads. The app itself never reads it:
 * `pnpm licences` lists it. Changed only with a migration, after Leo's yes.
 */
export const sourceLicence = sqliteTable("source_licence", {
  /** "municipium", "eventfrog"…: the name the proofs refer to. */
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  licence: text("licence").notNull(),
  /** yes: written in the licence; unclear: not forbidden but not written either (Leo decided to use it anyway). */
  commercialUse: text("commercial_use", { enum: ["yes", "unclear"] }).notNull(),
  /** What we must do in return: credit, no photos, same licence… */
  obligations: text("obligations").notNull(),
  /** active: its data are in the app; not_used: read, not imported. */
  status: text("status", { enum: ["active", "not_used"] }).notNull(),
});

/**
 * The proof of each licence: the page as a program saved it on a given day, kept in R2 (`whats-around-me-sources`, key
 * in `fileKey`) with its SHA-256, so that a changed file would no longer match. Rows and files are never changed nor
 * deleted, not even when a source is dropped: they cover the time we used it. Written by `pnpm save:licences` in the
 * whats-around-me-data repository.
 */
export const licenceProof = sqliteTable(
  "licence_proof",
  {
    /** "licences/<page>/<day>.html" in the R2 bucket. */
    fileKey: text("file_key").primaryKey(),
    licenceId: text("licence_id")
      .notNull()
      .references(() => sourceLicence.id),
    /** The page's own name: "municipium-forli", "eventfrog-api-offer"… */
    page: text("page").notNull(),
    savedAt: integer("saved_at", { mode: "timestamp_ms" }).notNull(),
    url: text("url").notNull(),
    /** The words we rely on, as the page writes them. */
    words: text("words").notNull(),
    sha256: text("sha256").notNull(),
  },
  (table) => [index("licence_proof_licence_id_idx").on(table.licenceId, table.savedAt)],
);

/**
 * The sites we have to write to before using their events, and how it went. Read by the page /admin/sources and, one
 * day, by the program that sends the emails: until then nobody is written to (docs/sources/README.md). A site leaves
 * the list when its licence is read and lets us use it: from then on it is in `source_licence`.
 */
export const sourceContact = sqliteTable("source_contact", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  /** Null for the towns whose address is not collected yet. */
  website: text("website"),
  area: text("area", { enum: SOURCE_AREAS }).notNull(),
  /**
   * What its terms say today. no_ban: neither yes nor no; needs_permission: only with permission, or not commercially;
   * to_check: not read yet; forbidden: only with a written agreement, so last.
   */
  terms: text("terms", { enum: ["no_ban", "needs_permission", "to_check", "forbidden"] }).notNull(),
  /** Only when we ask something else than the usual permission to show the events, also in an app that earns. */
  request: text("request"),
  /** Null until found. */
  email: text("email"),
  status: text("status", { enum: ["to_write", "sent", "granted", "refused"] }).notNull().default("to_write"),
  /** YYYY-MM-DD. */
  sentOn: text("sent_on"),
  answeredOn: text("answered_on"),
});

/**
 * What people say of an event (services/reviews). It is about a "subject", not a row of "event": those go when the event
 * ends, while its other dates and next year's edition have the same subject. Kept two years (DatabaseCleanup).
 */
export const eventReview = sqliteTable(
  "event_review",
  {
    id: text("id").primaryKey(),
    subject: text("subject").notNull(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    /** The event it was written on, and its title: for who checks the reported ones, and for Saved. */
    eventId: text("event_id").notNull(),
    eventTitle: text("event_title").notNull(),
    stars: integer("stars").notNull(),
    text: text("text"),
    /** The name its author chose to show: the profile has none. */
    authorName: text("author_name").notNull(),
    /** When it was written, or changed. */
    createdAt: integer("created_at", { mode: "timestamp_ms" }).notNull(),
    /** Someone reported it and the reviewer has not answered yet. */
    reportedAt: integer("reported_at", { mode: "timestamp_ms" }),
  },
  (table) => [
    uniqueIndex("event_review_subject_user_id_idx").on(table.subject, table.userId),
    index("event_review_user_id_idx").on(table.userId),
    index("event_review_reported_at_idx").on(table.reportedAt).where(sql`reported_at IS NOT NULL`),
  ],
);
