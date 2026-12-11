// Database tables (Cloudflare D1, i.e. SQLite), described with Drizzle.
// Migrations in /migrations are generated from this file with `pnpm db:generate`: never edit them by hand.
//
// The four account tables follow the shape Better Auth expects (https://better-auth.com/docs/concepts/database).
// Passwords never live in "user": Better Auth stores only their hash, in "account".

import { sql } from "drizzle-orm";
import { foreignKey, index, integer, primaryKey, sqliteTable, text } from "drizzle-orm/sqlite-core";

import type { Event } from "../../models/event";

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
    createdAt: timestamps.createdAt,
  },
  (table) => [primaryKey({ columns: [table.userId, table.eventId] })],
);

/** An email reminder for a saved event. The row exists only while the reminder is waiting to be sent. */
export const reminder = sqliteTable(
  "reminder",
  {
    userId: text("user_id").notNull(),
    eventId: text("event_id").notNull(),
    /** The day the email goes out, YYYY-MM-DD (the day before the event). */
    sendOn: text("send_on").notNull(),
    /** Language of the email: the one the user had when turning the reminder on. */
    locale: text("locale", { enum: ["en", "it"] }).notNull(),
  },
  (table) => [
    primaryKey({ columns: [table.userId, table.eventId] }),
    foreignKey({ columns: [table.userId, table.eventId], foreignColumns: [savedEvent.userId, savedEvent.eventId] }).onDelete(
      "cascade",
    ),
    index("reminder_send_on_idx").on(table.sendOn),
  ],
);
