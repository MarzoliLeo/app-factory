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
  // Always http://localhost:5173. If it is taken, `pnpm dev` stops with an error instead of opening a second
  // server on 5174: a server is already running, use that one. The e2e tests pass their own port (5175).
  server: { port: 5173, strictPort: true },
  build: {
    // MapLibre, the map library, is one 1.1 MB file (310 KB compressed) that cannot be split. It is downloaded only
    // when the Map page opens, so the warning about large files (default 500 KB) is raised to just above it.
    chunkSizeWarningLimit: 1200,
    rollupOptions: {
      onwarn(warning, warn) {
        // Routes without a page (/log, /language, the calendar file, auth) have no browser code by design:
        // React Router still asks for a browser file for each, and Rollup warns that it is empty.
        if (warning.code === "EMPTY_BUNDLE") return;
        warn(warning);
      },
    },
  },
}));
