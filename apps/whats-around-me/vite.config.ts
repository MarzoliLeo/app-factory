import { reactRouter } from "@react-router/dev/vite";
import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";

/** Where the end-to-end tests keep their own database, apart from the one used while developing. */
export const E2E_STATE_DIR = ".wrangler/e2e";

export default defineConfig(({ mode }) => ({
  plugins: [
    cloudflare({
      viteEnvironment: { name: "ssr" },
      // `pnpm dev --mode e2e` (used only by the tests) gets an empty, separate local database.
      persistState: mode === "e2e" ? { path: E2E_STATE_DIR } : true,
    }),
    tailwindcss(),
    reactRouter(),
    tsconfigPaths(),
  ],
}));
