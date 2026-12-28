import type { Route } from "./+types/source-picture";
import { cloudflareContext } from "../../server/cloudflare-context";
import { storedSourcePicture } from "../models/source-picture";

const ONE_HOUR = 60 * 60;

/**
 * GET /source-pictures/<source>/<name>: the photo of an event from a source, our copy in R2. Cloudflare's cache keeps
 * it for an hour only, and so do browsers: a photo someone asks to take down must be gone soon after we delete it.
 */
export async function loader({ request, context }: Route.LoaderArgs) {
  const { env, ctx } = context.get(cloudflareContext);
  const picture = storedSourcePicture(new URL(request.url).pathname);
  if (!picture) return notFound();

  // Cloudflare's own cache (the DOM types of the browser code hide its "default").
  const cache = (caches as unknown as { default: Cache }).default;
  const cached = await cache.match(request);
  if (cached) return cached;

  const object = await env.EVENT_PICTURES.get(picture.key);
  if (!object) return notFound();
  const response = new Response(object.body, {
    headers: {
      "Content-Type": picture.contentType,
      "Cache-Control": `public, max-age=${ONE_HOUR}`,
      ETag: object.httpEtag,
      "X-Content-Type-Options": "nosniff",
    },
  });
  ctx.waitUntil(cache.put(request, response.clone()));
  return response;
}

const notFound = () => new Response("Not found", { status: 404 });
