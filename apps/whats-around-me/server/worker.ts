// Entry point of the server. On Cloudflare, a "Worker" is a small program that receives every HTTP request
// to the site and returns the response. This one hands each request to React Router, which runs the matching
// route's loader and renders the page to HTML.

import { createRequestHandler, RouterContextProvider } from "react-router";

import { cloudflareContext } from "./cloudflare-context";

const handleRequest = createRequestHandler(() => import("virtual:react-router/server-build"), import.meta.env.MODE);

export default {
  fetch(request, env, ctx) {
    const context = new RouterContextProvider();
    context.set(cloudflareContext, { env, ctx });
    return handleRequest(request, context);
  },
} satisfies ExportedHandler<Env>;
