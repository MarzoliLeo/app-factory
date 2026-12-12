/**
 * The site has one address: SITE_URL (https://whatsaroundme.app-factory.ch). The old Cloudflare address
 * (*.workers.dev) still answers, so links shared before the domain keep working: pages are sent on to the
 * same path on the real address with a permanent redirect.
 *
 * Not redirected: forms and other non-GET requests (a redirect would drop what was sent), and /api/,
 * where a sign-in started on the old address may still come back to finish.
 */
export function canonicalRedirect(request: Request, siteUrl: string): Response | null {
  const url = new URL(request.url);
  const site = new URL(siteUrl);
  if (url.host === site.host || !url.hostname.endsWith(".workers.dev")) return null;
  if (request.method !== "GET" && request.method !== "HEAD") return null;
  if (url.pathname.startsWith("/api/")) return null;
  return Response.redirect(`${site.origin}${url.pathname}${url.search}`, 301);
}
