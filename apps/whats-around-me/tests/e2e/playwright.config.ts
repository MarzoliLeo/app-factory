// End-to-end tests: a real browser uses the app like a person would. Run with `pnpm test:e2e`.
//
// The tests are kept apart from the app:
// - their own server on port 5175, so they do not clash with `pnpm dev` on 5173;
// - their own database and bucket in .wrangler/e2e, recreated at every run with test events (seed-events.mjs), so they never
//   leave data in yours and do not depend on what the real sources publish;
// - `--mode e2e`, in which emails always go to the local test mailbox, never to a real address.
import { defineConfig, devices } from "@playwright/test";

import { E2E_STATE_DIR } from "../../vite.config";

const PORT = 5175;
const resetDatabase = `node -e "require('fs').rmSync('${E2E_STATE_DIR}', { recursive: true, force: true })"`;
const migrateDatabase = `pnpm exec wrangler d1 migrations apply DB --local --persist-to ${E2E_STATE_DIR}`;
// Test events around Cesena, with days relative to today (the search reads only from the database).
const seedEvents = `node tests/e2e/seed-events.mjs ${E2E_STATE_DIR}/seed.sql && pnpm exec wrangler d1 execute DB --local --persist-to ${E2E_STATE_DIR} --file ${E2E_STATE_DIR}/seed.sql`;
// The same file as a photo of the source and as an abstract image: the seeded events show them.
const putImage = (key: string) => `pnpm exec wrangler r2 object put ${key} --local --persist-to ${E2E_STATE_DIR} --file tests/e2e/fixtures/photo.webp --content-type image/webp`;
const seedImages = [
  "whats-around-me-event-pictures/sources/e2e/0123456789abcdef0123456789abcdef.webp",
  "whats-around-me-event-pictures/sources/e2e/0123456789abcdef0123456789abcde1.webp",
  "whats-around-me-event-pictures/sources/e2e/0123456789abcdef0123456789abcde2.webp",
  "whats-around-me-sources/event-images/fair/paper-01.webp",
].map(putImage).join(" && ");
const startServer = `pnpm dev --mode e2e --port ${PORT} --strictPort`;

export default defineConfig({
  testDir: ".",
  fullyParallel: false,
  retries: 0,
  reporter: "list",
  outputDir: "../../test-results",
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
  },
  projects: [{ name: "phone", use: { ...devices["Pixel 7"] } }],
  webServer: {
    command: `${resetDatabase} && ${migrateDatabase} && ${seedEvents} && ${seedImages} && ${startServer}`,
    cwd: "../..",
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
