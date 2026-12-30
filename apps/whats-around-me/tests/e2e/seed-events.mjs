// Test events for the end-to-end tests, around Cesena, with days relative to today: the tests no longer depend
// on what the real sources publish this week. Writes an SQL file; playwright.config.ts loads it into the test database.
// Usage: node tests/e2e/seed-events.mjs <output.sql>
import { writeFileSync } from "node:fs";

import { localDay } from "./local-day.mjs";

// A description much longer than the four lines an open event shows before "Show more", in two paragraphs.
const LONG_TEXT = `${"Una mostra di prova con un testo lungo. ".repeat(12)}\n\n${"Il secondo paragrafo racconta il resto. ".repeat(6)}`;
// Our copy of a source's photo: its file is tests/e2e/fixtures/photo.webp, put in the test bucket by playwright.config.ts.
const PICTURE = "https://whatsaroundme.app-factory.ch/source-pictures/e2e/0123456789abcdef0123456789abcdef.webp";
// A photo that is only on the source's server: the app must not show it.
const FOREIGN_PICTURE = "https://source.example/photo.webp";
const CESENA = { latitude: 44.139, longitude: 12.246 };

const events = [];
// One event on each of the next 12 days, a little further each time, all with their photo but one, whose photo
// is only on the source's server (the placeholder).
for (let offset = 0; offset < 12; offset++) {
  events.push({
    id: `day-${offset}`,
    title: `Fiera del giorno ${offset}`,
    english: `Fair of day ${offset}`,
    firstDay: localDay(offset),
    lastDay: localDay(offset),
    latitude: CESENA.latitude + offset * 0.01,
    longitude: CESENA.longitude,
    image: offset !== 1,
  });
}
// Two events already running (started before today, open every day for a month); the second has one of our abstract images.
for (const n of [1, 2]) {
  events.push({
    id: `running-${n}`,
    title: `Mostra in corso ${n}`,
    english: `Exhibition already on ${n}`,
    firstDay: localDay(-10),
    lastDay: localDay(30),
    latitude: CESENA.latitude - n * 0.01,
    longitude: CESENA.longitude,
    image: false,
    illustration: n === 2 ? "fair/paper-01" : null,
  });
}
// Two shows in the same theatre, ~3 km east: same coordinates, so no zoom can separate their pins.
for (const n of [1, 2]) {
  events.push({
    id: `theatre-${n}`,
    title: `Spettacolo a teatro ${n}`,
    english: `Theatre show ${n}`,
    firstDay: localDay(n),
    lastDay: localDay(n),
    latitude: CESENA.latitude,
    longitude: CESENA.longitude + 0.04,
    image: true,
  });
}
// A place with more events than travel whole with the search (EVENTS_AT_A_TIME), far from Cesena.
for (let n = 0; n < 150; n++) {
  const day = localDay(Math.floor(n / 10));
  events.push({
    id: `many-${n}`,
    title: `Evento numero ${n}`,
    english: `Event number ${n}`,
    firstDay: day,
    lastDay: day,
    latitude: 45.05 + (n % 10) * 0.004,
    longitude: 9.7 + Math.floor(n / 10) * 0.004,
    image: true,
  });
}
// Four events at the very same spot and one 400 m away, far from the others.
for (let n = 0; n < 5; n++) {
  const title = n === 0 ? "Near the spot" : `At the spot ${n}`;
  events.push({ id: `spot-${n}`, title, english: title, firstDay: localDay(n), lastDay: localDay(n), latitude: n === 0 ? 46.004 : 46, longitude: 8.95, image: true });
}

const quote = (value) => (value === null ? "NULL" : `'${String(value).replaceAll("'", "''")}'`);
const imageAt = (url) => ({ url, width: 1200, height: 800, credit: "Archivio di prova", licence: "CC BY-NC-SA 3.0", licenceUrl: "https://creativecommons.org/licenses/by-nc-sa/3.0/" });
const rows = events.map((event) => {
  const translations = { en: { title: event.english, description: null, url: null, openingHours: null } };
  const values = [
    `e2e:${event.id}`, "e2e", null, event.title, event.id === "running-1" ? LONG_TEXT : "Evento di prova", "fair", event.firstDay, event.lastDay, "[]",
    null, "Piazza del Popolo", "Cesena", event.latitude, event.longitude, null, '["everyone"]',
    JSON.stringify(imageAt(event.image ? PICTURE : FOREIGN_PICTURE)), event.illustration ?? null, event.id === "day-0" ? JSON.stringify({ kind: "paid", prices: "Intero € 10; ridotto € 8" }) : null, `https://example.com/${event.id}`, JSON.stringify(translations), `seed-${event.id}`,
  ];
  return `(${values.map((value) => (typeof value === "number" ? value : quote(value))).join(", ")})`;
});

// One statement per event: D1 refuses very long ones.
const sql = rows
  .map(
    (row) => `INSERT INTO event (id, source, group_id, title, description, category, first_day, last_day, days, opening_hours,
venue_name, address, latitude, longitude, edition, suggested_company, image, illustration, admission, url, translations, content_hash) VALUES
${row};
`,
  )
  .join("");
// Two more photos of "Fair of day 3" (the same file again: the test counts them).
const morePhotos = [1, 2].map((n) => ({ ...imageAt(PICTURE.replace(/f\.webp$/, `${n}.webp`)), credit: null }));
const gallery = `UPDATE event SET more_images = ${quote(JSON.stringify(morePhotos))} WHERE id = 'e2e:day-3';\n`;

// Seven people and what they say of "Exhibition already on 1", the latest first.
const REVIEWS = [
  [1, "Coda lunghissima e poca luce, non ci tornerei.", "Ivo"],
  [5, "Le sale al primo piano valgono da sole il viaggio. Noi siamo andati di giovedì sera e c'era poca gente.", "Marta"],
  [4, "Bella e ben spiegata, anche per i bambini.", "Paolo R."],
  [2, "Mi aspettavo più opere.", "Giulia"],
  [5, null, "Sam"],
  [5, "Audioguida gratis e personale gentile.", "Nadia"],
  [4, "Parcheggio comodo dietro la piazza.", "Luca"],
];
const reviews = REVIEWS.map(([stars, text, name], n) => {
  const at = Date.now() - n * 86_400_000;
  return `INSERT INTO user (id, name, email, email_verified) VALUES ('reader-${n}', '', 'reader-${n}@example.com', 1);
INSERT INTO event_review (id, subject, user_id, event_id, event_title, stars, text, author_name, created_at) VALUES
('review-${n}', 'mostra in corso 1|44.13,12.25', 'reader-${n}', 'e2e:running-1', 'Mostra in corso 1', ${stars}, ${quote(text)}, ${quote(name)}, ${at});
`;
}).join("");
writeFileSync(process.argv[2], sql + gallery + reviews);
