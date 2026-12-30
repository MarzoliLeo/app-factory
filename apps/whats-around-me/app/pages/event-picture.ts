import type { Route } from "./+types/event-picture";
import { cloudflareContext } from "../../server/cloudflare-context";
import { submissionEventId } from "../models/event-submission";
import { dayIn } from "../models/time-zone";
import { getCurrentUser } from "../services/auth/current-user";
import { createAgeCheck, createAuthService, createPictureStore, createReviewers, createStoredEvents, createSubmissionRepository } from "../services/container";
import { visitorTimeZone } from "../services/visitor-time-zone";

const ONE_DAY = 24 * 60 * 60;

/**
 * GET /event-pictures/<submission>/<file>: the picture of an event someone published. Everyone sees it once approved;
 * before that only its author and the reviewer, so the app never shows the public something nobody has checked. The
 * picture of an event for adults is also for the signed-in adults only.
 */
export async function loader({ request, params, context }: Route.LoaderArgs) {
  const cloudflare = context.get(cloudflareContext);
  const { env } = cloudflare;
  const key = `${params.submissionId}/${params.file}`;
  const submission = await createSubmissionRepository(env).find(params.submissionId);
  const online = submission?.publishedPictures.some((picture) => picture.key === key) ?? false;
  if (!submission || (!online && !submission.pictures.some((picture) => picture.key === key))) throw notFound();
  const isPublic = online && !(await createStoredEvents(env).isAdultsOnly(submissionEventId(submission.id)));
  if (!isPublic) {
    const user = await getCurrentUser(createAuthService(env, request), request);
    const isInvolved = user?.id === submission.userId || createReviewers(env).includes(user);
    if (!isInvolved && !online) throw notFound();
    if (!isInvolved && (await createAgeCheck(env).gateOf(user, dayIn(new Date(), visitorTimeZone(cloudflare, request))))) throw notFound();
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
