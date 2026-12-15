import { Link, NavLink, Outlet } from "react-router";

import { BrandMark, HeartIcon, ListIcon, PinIcon } from "../components/icons";
import { AccountLink } from "../components/layout/account-link";
import { LanguageSwitcher } from "../components/layout/language-switcher";
import { SourcesPanel } from "../components/layout/sources-panel";
import { useLastSearch } from "../hooks/use-last-search";
import { useMessages } from "../hooks/use-messages";

// Shared frame for the three main pages: brand on top, tab bar at the bottom.
export default function AppShell() {
  const t = useMessages();
  // Events and Map bring back the last search (the same place and dates), so moving between tabs never loses it.
  const lastSearch = useLastSearch();
  const tabs = [
    { to: `/${lastSearch}`, label: t.tabs.events, Icon: ListIcon },
    { to: `/map${lastSearch}`, label: t.tabs.map, Icon: PinIcon },
    { to: "/saved", label: t.tabs.saved, Icon: HeartIcon },
  ];

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col">
      <header className="flex items-center gap-2 px-4 pt-[max(1rem,env(safe-area-inset-top))]">
        {/* The logo always leads back to the start: the empty search bar. */}
        <Link to="/" viewTransition className="flex min-w-0 flex-1 items-center gap-2 rounded-field">
          <BrandMark />
          <span className="truncate text-base font-extrabold tracking-tight">{t.appName}</span>
        </Link>
        <LanguageSwitcher />
        <AccountLink />
      </header>

      <main className="flex-1 px-4 pt-4 pb-28">
        <Outlet />
        <footer className="mt-10 flex justify-center">
          <SourcesPanel />
        </footer>
      </main>

      <nav
        aria-label={t.appName}
        className="fixed inset-x-0 bottom-0 border-t border-border bg-background/95 pb-[env(safe-area-inset-bottom)] backdrop-blur"
      >
        <ul className="mx-auto flex max-w-xl justify-around">
          {tabs.map(({ to, label, Icon }) => (
            <li key={label}>
              <NavLink
                to={to}
                end
                className={({ isActive }) =>
                  `flex flex-col items-center gap-0.5 px-5 py-2.5 text-xs ${
                    isActive ? "font-bold text-accent-soft-foreground" : "text-muted"
                  }`
                }
              >
                <Icon className="size-6" />
                {label}
              </NavLink>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  );
}
