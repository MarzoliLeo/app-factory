import type { AppLoadContext, EntryContext, HandleErrorFunction } from "react-router";
import { isRouteErrorResponse, ServerRouter } from "react-router";
import { isbot } from "isbot";
import { renderToReadableStream } from "react-dom/server";

import { describeError, reportedPath } from "./models/error-report";
import { createErrorLogger } from "./services/container";

/**
 * Called by React Router for every error thrown in a loader or action: written to the Cloudflare log.
 * Not logged: requests the visitor cancelled, and answers like 404 or 401 that are thrown on purpose.
 */
export const handleError: HandleErrorFunction = (error, { request }) => {
	if (request.signal.aborted || isRouteErrorResponse(error)) return;
	const { message, detail } = describeError(error);
	createErrorLogger().report({
		source: "server",
		kind: request.method === "GET" ? "loader" : "action",
		message,
		detail,
		path: reportedPath(new URL(request.url)),
		userAgent: request.headers.get("user-agent"),
	});
};

export default async function handleRequest(
	request: Request,
	responseStatusCode: number,
	responseHeaders: Headers,
	routerContext: EntryContext,
	_loadContext: AppLoadContext,
) {
	let shellRendered = false;
	const userAgent = request.headers.get("user-agent");

	const body = await renderToReadableStream(
		<ServerRouter context={routerContext} url={request.url} />,
		{
			onError(error: unknown) {
				responseStatusCode = 500;
				// Log streaming rendering errors from inside the shell.  Don't log
				// errors encountered during initial shell rendering since they'll
				// reject and get logged in handleDocumentRequest.
				if (shellRendered) {
					console.error("Render failed after the page started streaming", error);
				}
			},
		},
	);
	shellRendered = true;

	// Ensure requests from bots and SPA Mode renders wait for all content to load before responding
	// https://react.dev/reference/react-dom/server/renderToPipeableStream#waiting-for-all-content-to-load-for-crawlers-and-static-generation
	if ((userAgent && isbot(userAgent)) || routerContext.isSpaMode) {
		await body.allReady;
	}

	responseHeaders.set("Content-Type", "text/html");
	// Pages must be checked again on every visit: a copy kept by the phone points to script files that a newer
	// release has removed, and the page would load without them (seen on an iPhone on 2026-12-11).
	if (!responseHeaders.has("Cache-Control")) responseHeaders.set("Cache-Control", "no-cache");
	return new Response(body, {
		headers: responseHeaders,
		status: responseStatusCode,
	});
}
