// Entry point of the server. On Cloudflare, a "Worker" is a small program that receives every HTTP request
// to the site and returns the response. This one hands each request to React Router, which runs the matching
// route's loader and renders the page to HTML. Every hour it also sends the reminder emails that are due, and
// once a day it saves the coverage and cleans the database (scheduled).

import { createRequestHandler, RouterContextProvider } from "react-router";
import * as serverBuild from "virtual:react-router/server-build";

import { dayIn } from "../app/models/time-zone";
import {
  createBilling,
  createCoverageRecorder,
  createEventSubmissions,
  createReminderSender,
  createReviewers,
  createReviewRemoval,
  createReviewRepository,
  createSubmissionNotifier,
  createSubmissionRepository,
  createTrialNoticeSender,
} from "../app/services/container";
import { createDatabase } from "../app/services/database/database";
import { DatabaseCleanup } from "../app/services/database/database-cleanup";
import { canonicalRedirect } from "./canonical-address";
import { cloudflareContext } from "./cloudflare-context";

// Entrypoint for the importers (service binding): see event-import-entrypoint.ts.
export { EventImport } from "./event-import-entrypoint";

// The app is loaded when the server starts, not inside the first request: Cloudflare gives startup its own time
// budget, while code loaded during a request counts against the 10 ms of CPU each request is allowed.
const handleRequest = createRequestHandler(serverBuild, import.meta.env.MODE);

/** What happens once a day is done at the run of this hour (UTC): the imports of the night, at 03:00, are over. */
const DAILY_HOUR_UTC = 6;

/** Header in which Cloudflare puts the visitor's IP address (used to limit sign-in attempts per person). */
const CLIENT_IP_HEADER = "cf-connecting-ip";

export default {
  fetch(request, env, ctx) {
    const redirect = canonicalRedirect(request, env.SITE_URL);
    if (redirect) return redirect;
    const context = new RouterContextProvider();
    context.set(cloudflareContext, { env, ctx, timeZone: request.cf?.timezone ?? null });
    return handleRequest(withLocalClientIp(request), context);
  },

  /**
   * Cron Trigger from wrangler.json ("triggers"): every hour, on the hour. Each run sends the reminders whose time
   * has come (the hour each person chose, in their own time zone) tells the reviewers about the events that arrived and the reviews reported and
   * keeps the subscriptions in step with Stripe (an email before a trial ends, a check on the periods that ended); the run at
   * DAILY_HOUR_UTC also saves how much of each area is covered and cleans the database.
   */
  scheduled(controller, env, ctx) {
    const now = new Date(controller.scheduledTime);
    if (now.getUTCHours() === DAILY_HOUR_UTC) {
      ctx.waitUntil(createCoverageRecorder(env).then((recorder) => recorder.run(now)));
      ctx.waitUntil(new DatabaseCleanup(createDatabase(env.DB)).run(now));
      ctx.waitUntil(createEventSubmissions(env).removeOld(dayIn(now, "UTC")));
      ctx.waitUntil(createReviewRemoval(env).ofOldOnes(now));
    }
    ctx.waitUntil(createReminderSender(env).run(now));
    ctx.waitUntil(createTrialNoticeSender(env).run(now));
    ctx.waitUntil(createBilling(env).then((billing) => billing?.refreshOverdue(now)));
    const notifier = createSubmissionNotifier(env, ctx);
    const reviewers = createReviewers(env).emails;
    ctx.waitUntil(notifier.tellReviewers(reviewers, createSubmissionRepository(env), now));
    ctx.waitUntil(notifier.tellAboutReports(reviewers, createReviewRepository(env), now));
  },
} satisfies ExportedHandler<Env>;

/** Locally there is no Cloudflare in front of the server: the visitor is this computer. */
function withLocalClientIp(request: Request): Request {
  if (!import.meta.env.DEV || request.headers.has(CLIENT_IP_HEADER)) return request;
  const headers = new Headers(request.headers);
  headers.set(CLIENT_IP_HEADER, "127.0.0.1");
  return new Request(request, { headers });
}
