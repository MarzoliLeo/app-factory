import { createContext } from "react-router";

/** What Cloudflare hands to every request. */
export interface CloudflareRequestContext {
  /** Bindings and secrets. */
  env: Env;
  /** The execution context (waitUntil). */
  ctx: ExecutionContext;
  /**
   * The visitor's time zone, guessed by Cloudflare from the IP address (request.cf.timezone, e.g. "Europe/Rome"),
   * or null when Cloudflare gave none. Read it with visitorTimeZone (app/services/visitor-time-zone.ts).
   */
  timeZone: string | null;
}

/** Typed key to read the Cloudflare context in loaders: `context.get(cloudflareContext).env`. */
export const cloudflareContext = createContext<CloudflareRequestContext>();
