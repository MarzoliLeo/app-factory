// The ready-made accounts of `pnpm try-out`. They exist only in its local database.
import { localDay } from "../../tests/e2e/local-day.mjs";

export const PASSWORD = "prova-prova-2026";

const DAY_MS = 24 * 60 * 60 * 1000;
const inDays = (days) => Date.now() + days * DAY_MS;
const LUGANO = { latitude: 46.0037, longitude: 8.9511 };

/** `subscription` and `events` are optional. The Stripe side of these subscriptions does not exist: they only show the plan. */
export const ACCOUNTS = [
  {
    name: "free",
    events: [{ id: "free-concert", title: "Concerto in piazza (account Free)", category: "music", inDays: 6, north: 0.006 }],
  },
  {
    name: "trial",
    // Two days left: the email that comes three days before is due.
    subscription: { status: "trialing", periodEndsAt: inDays(2) },
    events: [{ id: "trial-tasting", title: "Degustazione al lago (account in prova)", category: "food-festival", inDays: 7, north: -0.008 }],
  },
  {
    name: "pro",
    subscription: { status: "active", periodEndsAt: inDays(24) },
    events: [
      { id: "pro-night", title: "Notte di musica sul lungolago", category: "music", inDays: 9, north: 0.012, opened: 41, saved: 6 },
      { id: "pro-market", title: "Mercatino degli artigiani", category: "fair", inDays: 3, north: 0.002, picture: true, featured: true, opened: 184, saved: 27 },
      { id: "pro-waiting", title: "Evento in attesa di approvazione", category: "theatre", inDays: 12, north: 0.004, pending: true },
    ],
  },
  { name: "unpaid", subscription: { status: "past_due", periodEndsAt: inDays(20) } },
  // Approves the events: container.ts knows this address.
  { name: "reviewer" },
].map(({ events = [], ...account }) => ({ ...account, email: `${account.name}@example.com`, events: events.map(withPlaceAndDay) }));

function withPlaceAndDay({ inDays: days, north, ...event }) {
  return { ...event, day: localDay(days), latitude: LUGANO.latitude + north, longitude: LUGANO.longitude };
}
