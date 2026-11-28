import { createContext } from "react-router";

/** What Cloudflare hands to every request: bindings and secrets (env) and the execution context (ctx). */
export interface CloudflareRequestContext {
  env: Env;
  ctx: ExecutionContext;
}

/** Typed key to read the Cloudflare context in loaders: `context.get(cloudflareContext).env`. */
export const cloudflareContext = createContext<CloudflareRequestContext>();
