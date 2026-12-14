// The days the test server calls "today", "tomorrow"…: in the time zone it receives from Cloudflare.
// Locally there is no real Cloudflare in front: Miniflare (inside the dev server) saves the request.cf data of this
// computer's connection in node_modules/.mf/cf.json and hands it to every request, time zone included.
// Shared by seed-events.mjs (Node) and the tests (TypeScript, through local-day.d.mts).
import { readFileSync } from "node:fs";

const CF_DATA = new URL("../../node_modules/.mf/cf.json", import.meta.url);

/** The test server's time zone, e.g. "Europe/Zurich". */
export const SERVER_TIME_ZONE = JSON.parse(readFileSync(CF_DATA, "utf8")).timezone;

const format = new Intl.DateTimeFormat("en-CA", { timeZone: SERVER_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit" });

/** YYYY-MM-DD, `offset` days from today, in the test server's time zone. */
export function localDay(offset = 0) {
  return format.format(new Date(Date.now() + offset * 24 * 60 * 60 * 1000));
}
