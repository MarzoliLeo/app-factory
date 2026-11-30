// End-to-end tests: a real browser uses the app like a person would. Run with `pnpm test:e2e`.
//
// The tests are kept apart from the app:
// - their own server on port 5175, so they do not clash with `pnpm dev` on 5173;
// - their own empty database in .wrangler/e2e, recreated at every run, so they never leave data in yours;
// - `--mode e2e`, in which emails always go to the local test mailbox, never to a real address.
import { defineConfig, devices } from "@playwright/test";

import { E2E_STATE_DIR } from "../../vite.config";

const PORT = 5175;
const resetDatabase = `node -e "require('fs').rmSync('${E2E_STATE_DIR}', { recursive: true, force: true })"`;
const migrateDatabase = `pnpm exec wrangler d1 migrations apply DB --local --persist-to ${E2E_STATE_DIR}`;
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
    command: `${resetDatabase} && ${migrateDatabase} && ${startServer}`,
    cwd: "../..",
    url: `http://localhost:${PORT}`,
    reuseExistingServer: false,
    timeout: 120_000,
  },
});
