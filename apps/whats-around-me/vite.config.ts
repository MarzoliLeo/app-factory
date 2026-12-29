import { reactRouter } from "@react-router/dev/vite";
import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import tsconfigPaths from "vite-tsconfig-paths";

/** Where the end-to-end tests keep their own database, apart from the one used while developing.
 *  E2E_STATE_DIR picks another folder: the tests can then run while `pnpm dev --mode e2e` is open. */
export const E2E_STATE_DIR = process.env.E2E_STATE_DIR ?? ".wrangler/e2e";

/** The data of `pnpm try-out`, which chooses the folder. */
const TRY_OUT_STATE_DIR = process.env.TRY_OUT_STATE_DIR ?? ".wrangler/try-out-simulated";

const SEPARATE_STATE: Readonly<Record<string, string>> = { e2e: E2E_STATE_DIR, "try-out": TRY_OUT_STATE_DIR };

export default defineConfig(({ command, mode }) => ({
  plugins: [
    cloudflare({
      viteEnvironment: { name: "ssr" },
      // The tests and `pnpm try-out` have a local database of their own.
      persistState: SEPARATE_STATE[mode] ? { path: SEPARATE_STATE[mode] } : true,
    }),
    tailwindcss(),
    reactRouter(),
    tsconfigPaths(),
  ],
  // Always http://localhost:5173. If it is taken, `pnpm dev` stops with an error instead of opening a second
  // server on 5174: a server is already running, use that one. The e2e tests pass their own port (5175).
  server: { port: 5173, strictPort: true },
  // During `pnpm build` React Router starts a small Vite server of its own (to read the route files) and closes it at
  // the end, often while Vite is still preparing the libraries (React Aria, used by HeroUI, is large). esbuild then
  // prints "The build was canceled": harmless, the build is not affected. Silenced only for builds; a real error
  // still stops the build, because Vite reports it itself.
  ...(command === "build"
    ? { environments: { ssr: { optimizeDeps: { esbuildOptions: { logLevel: "silent" as const } } } } }
    : {}),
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
