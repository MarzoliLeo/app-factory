import type { Route } from "./+types/event-picture";
import { cloudflareContext } from "../../server/cloudflare-context";
import { getCurrentUser } from "../services/auth/current-user";
import { createAuthService, createPictureStore, createReviewers, createSubmissionRepository } from "../services/container";

const ONE_DAY = 24 * 60 * 60;

/**
 * GET /event-pictures/<submission>/<file>: the picture of an event someone published. Everyone sees it once approved;
 * before that only its author and the reviewer, so the app never shows the public something nobody has checked.
 */
export async function loader({ request, params, context }: Route.LoaderArgs) {
  const { env } = context.get(cloudflareContext);
  const key = `${params.submissionId}/${params.file}`;
  const submission = await createSubmissionRepository(env).find(params.submissionId);
  const isPublic = submission?.publishedPicture?.key === key;
  if (!submission || (!isPublic && submission.picture?.key !== key)) throw notFound();
  if (!isPublic) {
    const user = await getCurrentUser(createAuthService(env, request), request);
    if (user?.id !== submission.userId && !createReviewers(env).includes(user)) throw notFound();
  }
  const picture = await createPictureStore(env).read(key);
  if (!picture) throw notFound();
  return new Response(picture, {
    headers: {
      "Content-Type": "image/jpeg",
      "Cache-Control": isPublic ? `public, max-age=${ONE_DAY}` : "private, no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

const notFound = () => new Response("Not found", { status: 404 });
