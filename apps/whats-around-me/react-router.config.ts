import type { Config } from "@react-router/dev/config";

export default {
  // Server-side rendering: pages are rendered on the Cloudflare Worker, then made interactive in the browser.
  ssr: true,
  // Opt in now to the behaviour of the next major version, so upgrading later changes nothing.
  future: {
    v8_viteEnvironmentApi: true,
    v8_middleware: true,
    // Only in the published build. With `pnpm dev` or `pnpm try-out`, saving a page that has a clientLoader made the
    // tabs already open ask for a split file that does not exist there ("Route modules are only split in build mode").
    v8_splitRouteModules: process.env.NODE_ENV === "production",
    v8_passThroughRequests: true,
    v8_trailingSlashAwareDataRequests: true,
  },
} satisfies Config;
