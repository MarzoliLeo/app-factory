import type { Route } from "./+types/illustration";
import { cloudflareContext } from "../../server/cloudflare-context";
import { ILLUSTRATIONS, illustrationStorageKey } from "../models/illustration";

const ONE_YEAR = 365 * 24 * 60 * 60;

/**
 * GET /illustrations/<type>/<name>.webp: one of our illustrative images (models/illustration.ts), read from R2.
 * An image never changes once uploaded, so browsers keep it for a year and Cloudflare's cache answers the next
 * visitors of the same data centre without reading R2 again.
 */
export async function loader({ request, params, context }: Route.LoaderArgs) {
  const { env, ctx } = context.get(cloudflareContext);
  const key = `${params.category}/${params.file.replace(/\.webp$/, "")}`;
  if (!params.file.endsWith(".webp") || !ILLUSTRATIONS.has(key)) return notFound();

  // Cloudflare's own cache (the DOM types of the browser code hide its "default").
  const cache = (caches as unknown as { default: Cache }).default;
  const cached = await cache.match(request);
  if (cached) return cached;

  const object = await env.EVENT_IMAGES.get(illustrationStorageKey(key));
  if (!object) return notFound();
  const response = new Response(object.body, {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": `public, max-age=${ONE_YEAR}, immutable`,
      ETag: object.httpEtag,
      "X-Content-Type-Options": "nosniff",
    },
  });
  ctx.waitUntil(cache.put(request, response.clone()));
  return response;
}

const notFound = () => new Response("Not found", { status: 404 });
