// Unit tests: pure logic (dates, mapping, parsing), no browser and no server. Run with `pnpm test:unit`.
// Kept separate from vite.config.ts so the Cloudflare and React Router plugins are not loaded for them.
// Paths are relative to the app folder, where `pnpm test:unit` runs.
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    include: ["tests/unit/**/*.test.ts"],
    // query-plans.test.ts uses Node's own SQLite, which still prints a notice.
    poolOptions: { forks: { execArgv: ["--disable-warning=ExperimentalWarning"] } },
  },
});
