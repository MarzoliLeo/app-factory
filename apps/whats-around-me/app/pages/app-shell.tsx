import { Link, NavLink, Outlet, useLocation } from "react-router";

import { BrandMark, HeartIcon, ListIcon, PinIcon } from "../components/icons";
import { AccountMenu } from "../components/layout/account-menu";
import { SourcesPanel } from "../components/layout/sources-panel";
import { ButtonLink } from "../components/ui/button-link";
import { useLastSearch } from "../hooks/use-last-search";
import { useMessages } from "../hooks/use-messages";

/**
 * Shared frame for every page: brand and account on top. The three main pages are tabs at the bottom on a phone,
 * in the header on a computer. The map (.map-page) fills the screen: it takes the header's place on a phone and has
 * no footer.
 */
export default function AppShell() {
  const t = useMessages();
  // Whoever is already publishing does not need the invitation.
  const publishing = /^\/(my-events|review)/.test(useLocation().pathname);
  return (
    <div className="group/shell flex min-h-dvh flex-col">
      <header className="mx-auto grid w-full max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 pt-[max(1rem,env(safe-area-inset-top))] group-has-[.map-page]/shell:max-md:hidden md:grid-cols-[1fr_auto_1fr] md:px-6 md:pb-4">
        {/* The logo always leads back to the start: the empty search bar. */}
        <Link to="/" viewTransition className="flex min-w-0 items-center gap-2.5 justify-self-start rounded-field">
          <BrandMark className="size-7 shrink-0" />
          <span className="truncate text-lg font-extrabold tracking-tight">{t.appName}</span>
        </Link>
        <nav aria-label={t.appName} className="hidden md:block">
          <Tabs listClass="flex gap-1" tabClass="flex items-center gap-2 rounded-full px-4 py-2.5 transition-colors" activeClass="bg-accent-soft" iconClass="size-5" />
        </nav>
        <div className="justify-self-end">
          <AccountMenu />
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-3 pb-28 md:px-6 md:pt-2 md:pb-12">
        <Outlet />
        <footer className="mt-10 flex flex-wrap justify-center gap-x-2 group-has-[.map-page]/shell:hidden">
          {!publishing && (
            <ButtonLink to="/my-events" variant="ghost" size="sm" className="text-muted">
              {t.organiser.invite}
            </ButtonLink>
          )}
          <SourcesPanel />
        </footer>
      </main>

      <nav
        aria-label={t.appName}
        className="fixed inset-x-0 bottom-0 z-10 border-t border-separator bg-background pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <Tabs
          listClass="grid h-16 grid-cols-3"
          tabClass="flex h-full flex-col items-center justify-center gap-0.5 text-[0.8125rem] transition-colors"
          iconClass="size-6"
        />
      </nav>
    </div>
  );
}

type TabsProps = { listClass: string; tabClass: string; activeClass?: string; iconClass: string };

/** Events, Map, Saved. Events and Map bring back the last search (place and dates), so changing tab never loses it. */
function Tabs({ listClass, tabClass, activeClass = "", iconClass }: TabsProps) {
  const t = useMessages();
  const lastSearch = useLastSearch();
  const tabs = [
    { to: `/${lastSearch}`, label: t.tabs.events, Icon: ListIcon },
    { to: `/map${lastSearch}`, label: t.tabs.map, Icon: PinIcon },
    { to: "/saved", label: t.tabs.saved, Icon: HeartIcon },
  ];
  return (
    <ul className={listClass}>
      {tabs.map(({ to, label, Icon }) => (
        <li key={label}>
          <NavLink
            to={to}
            end
            className={({ isActive }) =>
              `${tabClass} ${isActive ? `font-bold text-accent-soft-foreground ${activeClass}` : "font-medium text-muted hover:text-foreground"}`
            }
          >
            <Icon className={iconClass} />
            {label}
          </NavLink>
        </li>
      ))}
    </ul>
  );
}
