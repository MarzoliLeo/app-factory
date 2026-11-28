import type { Config } from "@react-router/dev/config";

export default {
  // Server-side rendering: pages are rendered on the Cloudflare Worker, then made interactive in the browser.
  ssr: true,
  // Opt in now to the behaviour of the next major version, so upgrading later changes nothing.
  future: {
    v8_viteEnvironmentApi: true,
    v8_middleware: true,
    v8_splitRouteModules: true,
    v8_passThroughRequests: true,
    v8_trailingSlashAwareDataRequests: true,
  },
} satisfies Config;
