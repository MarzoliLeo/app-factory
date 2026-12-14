import { useEffect, useState } from "react";
import { isRouteErrorResponse, Links, Meta, Outlet, Scripts, ScrollRestoration, useRouteLoaderData } from "react-router";

import type { Route } from "./+types/root";
import { useForgetSearchesOnSubmit } from "./hooks/use-forget-searches-on-submit";
import { useMessages } from "./hooks/use-messages";
import { localeFromRequest } from "./i18n/locale-cookie";
import { cloudflareContext } from "../server/cloudflare-context";
import { getCurrentUser } from "./services/auth/current-user";
import { createAuthService } from "./services/container";
import { visitorTimeZone } from "./services/visitor-time-zone";
import { dayIn, TIME_ZONE_UNKNOWN } from "./models/time-zone";
import { listenForBrowserErrors, reportBrowserError } from "./services/logging/browser-error-reporter";
import { DEFAULT_LOCALE, type Locale } from "./i18n/messages";
import "./app.css";

export const links: Route.LinksFunction = () => [
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
  { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Overpass:wght@400..800&display=swap" },
];

/**
 * Shared by every page: the language, whether someone is signed in (for the header) and the visitor's today
 * (for the date panel: useToday). Without the visitor's time zone every page stops on the error below.
 */
export async function loader({ request, context }: Route.LoaderArgs) {
  const cloudflare = context.get(cloudflareContext);
  const today = dayIn(new Date(), visitorTimeZone(cloudflare, request));
  const user = await getCurrentUser(createAuthService(cloudflare.env, request), request);
  return { locale: await localeFromRequest(request), signedIn: user !== null, today };
}

export function Layout({ children }: { children: React.ReactNode }) {
  const data = useRouteLoaderData<typeof loader>("root");
  const locale: Locale = data?.locale ?? DEFAULT_LOCALE;
  return (
    <html lang={locale}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content="#7a4421" />
        <Meta />
        <Links />
      </head>
      <body>
        {children}
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  useEffect(listenForBrowserErrors, []);
  useForgetSearchesOnSubmit();
  return <Outlet />;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const t = useMessages();
  let title = t.errorTitle;
  let details = t.errorBody;
  let stack: string | undefined;

  const expected = isRouteErrorResponse(error) && error.status < 500;
  const code = useReportedError(error, expected);

  if (isRouteErrorResponse(error) && error.data?.reason === TIME_ZONE_UNKNOWN) {
    title = t.timeZoneTitle;
    details = t.timeZoneBody;
  } else if (isRouteErrorResponse(error)) {
    title = error.status === 404 ? t.notFoundTitle : title;
    details = error.status === 404 ? t.notFoundBody : error.statusText || details;
  } else if (import.meta.env.DEV && error instanceof Error) {
    details = error.message;
    stack = error.stack;
  }

  return (
    <main className="mx-auto max-w-xl p-6">
      <p className="text-sm font-bold text-accent-ink">{t.appName}</p>
      <h1 className="mt-2 text-2xl font-extrabold">{title}</h1>
      <p className="mt-2 text-ink-muted">{details}</p>
      {!expected && (
        <div className="mt-4 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="rounded-control bg-accent px-4 py-2 text-sm font-bold text-on-accent"
          >
            {t.errorRetry}
          </button>
          <a href="/" className="rounded-control border border-line-strong px-4 py-2 text-sm font-bold">
            {t.errorHome}
          </a>
        </div>
      )}
      {code && <p className="mt-4 text-xs text-ink-muted">{t.errorCode(code)}</p>}
      {stack && (
        <pre className="mt-4 overflow-x-auto rounded-card bg-surface p-4 text-xs">
          <code>{stack}</code>
        </pre>
      )}
    </main>
  );
}

/** Tells the server about the error once, from the browser, and returns the code to show (null for 404s and the like). */
function useReportedError(error: unknown, expected: boolean): string | null {
  const [code, setCode] = useState<string | null>(null);
  useEffect(() => {
    if (!expected) setCode(reportBrowserError("error-page", error));
  }, [error, expected]);
  return code;
}
