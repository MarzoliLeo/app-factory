import { exec } from "node:child_process";
import { readFileSync } from "node:fs";
import { promisify } from "node:util";
import { hashPassword } from "better-auth/crypto";
import { getPlatformProxy } from "wrangler";

import { ACCOUNTS, PASSWORD } from "./accounts.mjs";

const run = promisify(exec);

const PAGE = 2000;
const ROWS_AT_ONCE = 500;
const LUGANO = { latitude: 46.0037, longitude: 8.9511 };
/** Photos of the events nearest to Lugano; further away they show the placeholder. */
const PHOTOS = 150;
const PHOTOS_AT_ONCE = 5;
const USER_AGENT = "whats-around-me/0.1";
const PICTURE = "tests/e2e/fixtures/photo.webp";
const FEATURED_DAYS = 30;
const DAY_MS = 24 * 60 * 60 * 1000;

/** Fills an empty local database and bucket: the public events of the published site, some of their photos, the ready accounts. */
export async function prepareData(folder) {
  const { env, dispose } = await getPlatformProxy({ persist: { path: `${folder}/v3` } });
  try {
    console.log("Copying the events from the published site (only reading)…");
    const events = await publicEvents();
    await insert(env.DB, "event", events);
    console.log(`${events.length} events. Copying the photos around Lugano…`);
    console.log(`${await copyPhotos(env.EVENT_PICTURES, events)} photos. Preparing the accounts…`);
    await addAccounts(env);
  } finally {
    await dispose();
  }
}

/** Not the ones people published: those are theirs. The hidden duplicates are left out too. */
async function publicEvents() {
  const where = "duplicate_of IS NULL AND source <> 'organiser'";
  const [{ rows }] = await readOnline(`SELECT count(*) AS rows FROM event WHERE ${where}`);
  const pages = Array.from({ length: Math.ceil(rows / PAGE) }, (_, page) => `SELECT * FROM event WHERE ${where} ORDER BY id LIMIT ${PAGE} OFFSET ${page * PAGE}`);
  return (await Promise.all(pages.map(readOnline))).flat();
}

async function readOnline(query) {
  const { stdout } = await run(`pnpm exec wrangler d1 execute DB --remote --json --command "${query}"`, { maxBuffer: 256 * 1024 * 1024 });
  return JSON.parse(stdout)[0].results;
}

/** Many rows in one statement, as JSON: one statement a row takes minutes. */
async function insert(database, table, rows) {
  if (rows.length === 0) return;
  const columns = Object.keys(rows[0]);
  const values = columns.map((column) => `json_extract(value, '$.${column}')`);
  const statement = database.prepare(`INSERT INTO ${table} (${columns.join(", ")}) SELECT ${values.join(", ")} FROM json_each(?)`);
  for (let start = 0; start < rows.length; start += ROWS_AT_ONCE) {
    await statement.bind(JSON.stringify(rows.slice(start, start + ROWS_AT_ONCE))).run();
  }
}

async function copyPhotos(bucket, events) {
  const distance = ({ latitude, longitude }) => Math.hypot(latitude - LUGANO.latitude, (longitude - LUGANO.longitude) * 0.7);
  const wanted = events
    .filter(({ image }) => image?.includes("/source-pictures/"))
    .sort((a, b) => distance(a) - distance(b))
    .slice(0, PHOTOS)
    .map(({ image }) => JSON.parse(image).url);
  let copied = 0;
  for (let start = 0; start < wanted.length; start += PHOTOS_AT_ONCE) {
    await Promise.all(
      wanted.slice(start, start + PHOTOS_AT_ONCE).map(async (url) => {
        const answer = await fetch(url, { headers: { "User-Agent": USER_AGENT } });
        if (!answer.ok) return;
        await bucket.put(new URL(url).pathname.replace("/source-pictures/", "sources/"), await answer.arrayBuffer());
        copied++;
      }),
    );
  }
  return copied;
}

async function addAccounts({ DB, EVENT_PICTURES }) {
  const now = Date.now();
  const password = await hashPassword(PASSWORD);
  const submissions = ACCOUNTS.flatMap(({ name, email, events }) => events.map((event) => ({ ...event, userId: name, contact: email })));
  const pictured = submissions.filter(({ picture }) => picture);
  for (const { id } of pictured) await EVENT_PICTURES.put(pictureOf(id).key, readFileSync(PICTURE));

  await insert(DB, "user", ACCOUNTS.map(({ name, email }) => ({ id: name, name: email, email, email_verified: 1 })));
  await insert(DB, "account", ACCOUNTS.map(({ name }) => ({ id: name, account_id: name, provider_id: "credential", user_id: name, password })));
  await insert(
    DB,
    "subscription",
    ACCOUNTS.filter(({ subscription }) => subscription).map(({ name, subscription }) => ({
      user_id: name,
      customer_id: `try-out-${name}`,
      status: subscription.status,
      period_ends_at: subscription.periodEndsAt,
      trial_used: 1,
      locale: "it",
      time_zone: "Europe/Zurich",
    })),
  );
  await insert(DB, "event_submission", submissions.map((event) => toSubmission(event, now)));
  await insert(DB, "event", submissions.filter(({ pending }) => !pending).map(toEvent));
  await insert(
    DB,
    "featured_event",
    submissions.filter(({ featured }) => featured).map(({ id, userId }) => ({ submission_id: id, user_id: userId, featured_at: now, until: now + FEATURED_DAYS * DAY_MS })),
  );
}

const DESCRIPTION = "Evento inventato, solo per provare l'app.";
const ORGANISER = "Organizzatore di prova";
const ADDRESS = "Lungolago, Lugano";

const pictureOf = (id) => ({ key: `${id}/photo.jpg`, width: 480, height: 320 });

function toSubmission({ id, userId, contact, title, category, day, latitude, longitude, picture, pending = false, opened = 0, saved = 0 }, now) {
  const pictures = JSON.stringify(picture ? [pictureOf(id)] : []);
  const details = {
    ...{ title, description: DESCRIPTION, category, firstDay: day, lastDay: day, startTime: "20:00", endTime: null, venueName: null, address: ADDRESS },
    ...{ latitude, longitude, admission: null, link: null, organiserName: ORGANISER, contact, phone: null, poster: false, adultsOnly: false },
  };
  return {
    ...{ id, user_id: userId, status: pending ? "pending" : "approved", details: JSON.stringify(details), pictures, published_pictures: pending ? "[]" : pictures },
    ...{ published_at: pending ? null : now, last_day: day, locale: "it", submitted_at: now, created_at: now, opened, saved },
  };
}

function toEvent({ id, title, category, day, latitude, longitude, picture }) {
  const image = picture ? { url: `/event-pictures/${id}/photo.jpg`, width: 480, height: 320, credit: ORGANISER, licence: null, licenceUrl: null } : null;
  return {
    ...{ id: `organiser:${id}`, source: "organiser", title, description: DESCRIPTION, category, first_day: day, last_day: day, days: "[]", opening_hours: "dalle 20:00" },
    ...{ address: ADDRESS, latitude, longitude, suggested_company: "[]", image: JSON.stringify(image), organiser: JSON.stringify({ name: ORGANISER, link: null, poster: false }) },
    ...{ url: `http://localhost:5173/?lat=${latitude}&lon=${longitude}&from=${day}&to=${day}&event=organiser:${id}`, translations: "{}", content_hash: "try-out" },
  };
}
