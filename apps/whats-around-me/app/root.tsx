import { useEffect, useState } from "react";
import { Button, buttonVariants } from "@heroui/react";
import { I18nProvider } from "react-aria-components";
import { isRouteErrorResponse, Links, Meta, Outlet, Scripts, ScrollRestoration, useRouteLoaderData, type ShouldRevalidateFunctionArgs } from "react-router";

import type { Route } from "./+types/root";
import { useForgetPagesOnSubmit } from "./hooks/use-forget-pages-on-submit";
import { useMessages } from "./hooks/use-messages";
import { onlyOpensEvent } from "./hooks/use-open-event";
import { useQuietEventChanges } from "./hooks/use-quiet-event-changes";
import { localeFromRequest } from "./i18n/locale-cookie";
import { cloudflareContext } from "../server/cloudflare-context";
import { getCurrentUser } from "./services/auth/current-user";
import { createAuthService, createReviewers } from "./services/container";
import { visitorTimeZone } from "./services/visitor-time-zone";
import { guideDone } from "./models/search-guide";
import { BROWSER_BAR_COLORS, themeFromCookies } from "./models/theme";
import { readTownPath } from "./models/town-page";
import { dayIn, TIME_ZONE_UNKNOWN } from "./models/time-zone";
import { listenForBrowserErrors, reportBrowserError } from "./services/logging/browser-error-reporter";
import { DEFAULT_LOCALE, type Locale } from "./i18n/messages";
import overpass from "@fontsource-variable/overpass/files/overpass-latin-wght-normal.woff2?url";
import "./app.css";

export const links: Route.LinksFunction = () => [
  { rel: "preload", href: overpass, as: "font", type: "font/woff2", crossOrigin: "anonymous" },
  { rel: "icon", href: "/favicon.ico", sizes: "32x32" },
  { rel: "icon", href: "/favicon.svg", type: "image/svg+xml" },
  { rel: "apple-touch-icon", href: "/apple-touch-icon.png" },
];

/** For every page: the browser's tab always has the app's name. */
export const meta: Route.MetaFunction = () => [
  { title: "What's around me?" },
  { name: "description", content: "Concerts, fairs, food festivals, exhibitions and celebrations near you." },
];

/**
 * Shared by every page: the language, the theme (null: the device's), whether someone is signed in and is the reviewer (for the header) and the visitor's today
 * (for the date panel: useToday). Without the visitor's time zone every page stops on the error below.
 */
export async function loader({ request, context }: Route.LoaderArgs) {
  const cloudflare = context.get(cloudflareContext);
  const today = dayIn(new Date(), visitorTimeZone(cloudflare, request));
  const user = await getCurrentUser(createAuthService(cloudflare.env, request), request);
  return { locale: await localeFromRequest(request), theme: themeFromCookies(request.headers.get("Cookie")), guide: !guideDone(request.headers.get("Cookie")), signedIn: user !== null, reviewer: createReviewers(cloudflare.env).includes(user), today };
}

/**
 * Opening an event or going to another page changes nothing here: asking the server again would only make the change of
 * page wait. After a form (sign in, language…) and with a new search it is read again.
 */
export function shouldRevalidate(args: ShouldRevalidateFunctionArgs) {
  // The town pages have their own language: entering, leaving or changing one can change it.
  if (readTownPath(args.currentUrl.pathname)?.locale !== readTownPath(args.nextUrl.pathname)?.locale) return true;
  const changesPage = !args.formMethod && args.currentUrl.pathname !== args.nextUrl.pathname;
  return changesPage || onlyOpensEvent(args) ? false : args.defaultShouldRevalidate;
}

/** The full locale for React Aria: Italian as in Italy; English with Monday-first weeks and day/month dates. */
const ARIA_LOCALES: Record<Locale, string> = { it: "it-IT", en: "en-GB" };

export function Layout({ children }: { children: React.ReactNode }) {
  const data = useRouteLoaderData<typeof loader>("root");
  const locale: Locale = data?.locale ?? DEFAULT_LOCALE;
  const theme = data?.theme ?? null;
  return (
    <html lang={locale} data-theme={theme ?? undefined}>
      <head>
        <meta charSet="utf-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
        <meta name="theme-color" content={BROWSER_BAR_COLORS[theme ?? "light"]} media="(prefers-color-scheme: light)" />
        <meta name="theme-color" content={BROWSER_BAR_COLORS[theme ?? "dark"]} media="(prefers-color-scheme: dark)" />
        <Meta />
        <Links />
      </head>
      <body>
        {/* HeroUI (React Aria) formats dates and labels its controls in this language, the same on the server and in
            the browser, so calendars never switch language while the page loads. */}
        <I18nProvider locale={ARIA_LOCALES[locale]}>{children}</I18nProvider>
        <ScrollRestoration />
        <Scripts />
      </body>
    </html>
  );
}

export default function App() {
  useEffect(listenForBrowserErrors, []);
  useForgetPagesOnSubmit();
  useQuietEventChanges();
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
      <p className="text-sm font-bold text-accent-soft-foreground">{t.appName}</p>
      <h1 className="mt-2 text-2xl font-extrabold tracking-tight">{title}</h1>
      <p className="mt-2 text-muted">{details}</p>
      {!expected && (
        <div className="mt-4 flex flex-wrap gap-2">
          <Button onPress={() => window.location.reload()}>{t.errorRetry}</Button>
          {/* A full page load: after an error the app's state may be broken, so it starts again from scratch. */}
          <a href="/" className={buttonVariants({ variant: "secondary" })}>
            {t.errorHome}
          </a>
        </div>
      )}
      {code && <p className="mt-4 text-xs text-muted">{t.errorCode(code)}</p>}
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
