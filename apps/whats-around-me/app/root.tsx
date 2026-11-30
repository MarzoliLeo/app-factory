import { isRouteErrorResponse, Links, Meta, Outlet, Scripts, ScrollRestoration, useRouteLoaderData } from "react-router";

import type { Route } from "./+types/root";
import { useMessages } from "./hooks/use-messages";
import { localeFromRequest } from "./i18n/locale-cookie";
import { cloudflareContext } from "../server/cloudflare-context";
import { getCurrentUser } from "./services/auth/current-user";
import { createAuthService } from "./services/container";
import { DEFAULT_LOCALE, type Locale } from "./i18n/messages";
import "./app.css";

export const links: Route.LinksFunction = () => [
  { rel: "preconnect", href: "https://fonts.googleapis.com" },
  { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
  { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Overpass:wght@400..800&display=swap" },
];

/** Shared by every page: the language, and whether someone is signed in (for the header). */
export async function loader({ request, context }: Route.LoaderArgs) {
  const auth = createAuthService(context.get(cloudflareContext).env, request);
  const user = await getCurrentUser(auth, request);
  return { locale: await localeFromRequest(request), signedIn: user !== null };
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
  return <Outlet />;
}

export function ErrorBoundary({ error }: Route.ErrorBoundaryProps) {
  const t = useMessages();
  let title = t.errorTitle;
  let details = t.errorBody;
  let stack: string | undefined;

  if (isRouteErrorResponse(error)) {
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
      {stack && (
        <pre className="mt-4 overflow-x-auto rounded-card bg-surface p-4 text-xs">
          <code>{stack}</code>
        </pre>
      )}
    </main>
  );
}
