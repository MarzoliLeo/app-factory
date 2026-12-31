import { data, isRouteErrorResponse } from "react-router";

import { reportBrowserError } from "../logging/browser-error-reporter";
import type { SubmissionProblem } from "./submission-request";

/**
 * Sends the form of an event, from the browser. When the network or the server fails the form stays, with everything
 * written in it and a notice, instead of leaving the place to the error page. `onSent`: the server has it (its answer is a redirect).
 */
export async function sendEvent<T>(send: () => Promise<T>, onSent?: () => Promise<void>): Promise<T | ReturnType<typeof data<SubmissionProblem>>> {
  try {
    return await send();
  } catch (answer) {
    if (answer instanceof Response) {
      await onSent?.().catch(() => {});
      throw answer;
    }
    // Signed out meanwhile, or not theirs: the app has its own pages for these.
    if (isRouteErrorResponse(answer) && answer.status < 500) throw answer;
    // As a failure (503), or the app would ask the same network for the page again and end on the error page after all.
    return data<SubmissionProblem>({ errors: {}, notSent: reportBrowserError("event-not-sent", answer) }, { status: 503 });
  }
}
