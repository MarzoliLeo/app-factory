import type { Route } from "./+types/sitemap";
import { cloudflareContext } from "../../server/cloudflare-context";
import { dayIn } from "../models/time-zone";
import { createSitemap, workersCache } from "../services/container";

/** The events change once a night. */
const ONE_DAY = 24 * 60 * 60;

/** GET /sitemap.xml, for the search engines (named in robots.txt). Written once a day, then answered from the cache. */
export async function loader({ request, context }: Route.LoaderArgs) {
  const { env, ctx } = context.get(cloudflareContext);
  const cache = workersCache();
  const address = new URL("/sitemap.xml", request.url).toString();
  const ready = await cache?.match(address);
  if (ready) return ready;
  const body = await createSitemap(env).write(dayIn(new Date(), "UTC"));
  const response = new Response(body, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": `public, max-age=${ONE_DAY}` } });
  if (cache) ctx.waitUntil(cache.put(address, response.clone()));
  return response;
}
