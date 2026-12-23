import { Link, NavLink, Outlet, useLocation } from "react-router";

import { BrandMark, CalendarIcon, HeartIcon, ListIcon, PinIcon } from "../components/icons";
import { AccountMenu } from "../components/layout/account-menu";
import { SourcesPanel } from "../components/layout/sources-panel";
import { useLastSearch } from "../hooks/use-last-search";
import { usePageLoading } from "../hooks/use-page-loading";
import { useMessages } from "../hooks/use-messages";

/** The pages that list events taken from the sources: the others have nothing to credit. */
const SOURCES_ON = ["/", "/saved"];

/**
 * Shared frame for every page: brand and account on top. The four main pages are tabs at the bottom on a phone,
 * in the header on a computer. The map (.map-page) fills the screen: it takes the header's place on a phone.
 */
export default function AppShell() {
  const t = useMessages();
  const { pathname } = useLocation();
  return (
    <div className="group/shell flex min-h-dvh flex-col">
      <header className="mx-auto grid w-full max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 pt-[max(1rem,env(safe-area-inset-top))] group-has-[.map-page]/shell:max-md:hidden md:grid-cols-[1fr_auto_1fr] md:px-6 md:pb-4">
        {/* The logo always leads back to the start: the empty search bar. */}
        <Link to="/" viewTransition className="flex min-w-0 items-center gap-2.5 justify-self-start rounded-field">
          <BrandMark className="size-7 shrink-0" />
          <span className="truncate text-lg font-extrabold tracking-tight">{t.appName}</span>
        </Link>
        <nav aria-label={t.appName} className="hidden md:block">
          {/* Overpass draws its letters above the middle of the line: moved down, they stand level with the icon. */}
          <Tabs
            listClass="flex gap-1"
            tabClass="flex items-center gap-2 rounded-full px-4 py-2.5 transition-colors"
            activeClass="bg-accent-soft"
            iconClass="size-5"
            labelClass="relative top-[0.11em]"
          />
        </nav>
        <div className="justify-self-end">
          <AccountMenu />
        </div>
      </header>

      <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-3 pb-28 md:px-6 md:pt-2 md:pb-12">
        <Outlet />
        {SOURCES_ON.includes(pathname) && (
          <footer className="mt-10 flex justify-center">
            <SourcesPanel />
          </footer>
        )}
      </main>

      <nav
        aria-label={t.appName}
        className="fixed inset-x-0 bottom-0 z-10 border-t border-separator bg-background pb-[env(safe-area-inset-bottom)] md:hidden"
      >
        <Tabs
          listClass="grid h-16 grid-cols-4"
          tabClass="flex h-full flex-col items-center justify-center gap-0.5 text-[0.8125rem] transition-colors"
          iconClass="size-6"
        />
      </nav>
    </div>
  );
}

type TabsProps = { listClass: string; tabClass: string; activeClass?: string; iconClass: string; labelClass?: string };

/**
 * Events, Map, My events (what the person publishes), Saved. Events and Map bring back the last search (place and
 * dates), so changing tab never loses it. The tapped tab lights up at once, and the code of every tab is downloaded in
 * advance (prefetch), so only the data of a page never seen is waited for.
 */
function Tabs({ listClass, tabClass, activeClass = "", iconClass, labelClass }: TabsProps) {
  const t = useMessages();
  const lastSearch = useLastSearch();
  const here = useLocation().pathname;
  const page = usePageLoading()?.pathname ?? here;
  const tabs = [
    { path: "/", to: `/${lastSearch}`, label: t.tabs.events, Icon: ListIcon },
    { path: "/map", to: `/map${lastSearch}`, label: t.tabs.map, Icon: PinIcon },
    { path: "/my-events", to: "/my-events", label: t.tabs.myEvents, Icon: CalendarIcon },
    { path: "/saved", to: "/saved", label: t.tabs.saved, Icon: HeartIcon },
  ];
  return (
    <ul className={listClass}>
      {tabs.map(({ path, to, label, Icon }) => (
        <li key={label}>
          <NavLink
            to={to}
            end={to !== "/my-events"}
            prefetch="render"
            className={
              `${tabClass} ${page === path || (path !== "/" && page.startsWith(`${path}/`)) ? `font-bold text-accent-soft-foreground ${activeClass}` : "font-medium text-muted hover:text-foreground"}`
            }
          >
            <Icon className={iconClass} />
            <span className={labelClass}>{label}</span>
          </NavLink>
        </li>
      ))}
    </ul>
  );
}
