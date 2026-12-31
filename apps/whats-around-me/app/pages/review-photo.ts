import type { Route } from "./+types/review-photo";
import { cloudflareContext } from "../../server/cloudflare-context";
import { REVIEW_PHOTOS_FOLDER } from "../models/event-review";
import { getCurrentUser } from "../services/auth/current-user";
import { createAuthService, createPictureStore, createReviewers, createReviewRepository } from "../services/container";

const ONE_HOUR = 60 * 60;

/**
 * GET /review-photos/<review>/<file>: a photo of a review, for everyone. While someone has reported the review only its
 * author and the reviewer see it, and once the review is gone nobody does.
 */
export async function loader({ request, params, context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext);
  const key = `${REVIEW_PHOTOS_FOLDER}/${params.reviewId}/${params.file}`;
  const review = await createReviewRepository(env).find(params.reviewId);
  if (!review?.photos.some((photo) => photo.key === key)) throw notFound();
  if (review.reportedAt) {
    const user = await getCurrentUser(createAuthService(env, request), request);
    if (user?.id !== review.userId && !createReviewers(env).includes(user)) throw notFound();
  }
  const picture = await createPictureStore(env).read(key);
  if (!picture) throw notFound();
  return new Response(picture, {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": review.reportedAt ? "private, no-store" : `public, max-age=${ONE_HOUR}`,
      "X-Content-Type-Options": "nosniff",
    },
  });
}

const notFound = () => new Response("Not found", { status: 404 });
