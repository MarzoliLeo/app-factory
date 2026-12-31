import { Link, NavLink, Outlet, useLocation } from "react-router";

import { BrandMark, CalendarIcon, HeartIcon, ListIcon, PinIcon, TagIcon } from "../components/icons";
import { AccountMenu } from "../components/layout/account-menu";
import { LegalLinks } from "../components/legal/legal-links";
import { SourcesPanel } from "../components/layout/sources-panel";
import { useLastSearch } from "../hooks/use-last-search";
import { usePageLoading } from "../hooks/use-page-loading";
import { readTownPath } from "../models/town-page";
import { useMessages } from "../hooks/use-messages";

/** The pages that list events taken from the sources: the others have nothing to credit. */
const SOURCES_ON = ["/", "/map", "/saved"];
/** Where the legal pages are linked too: not over the map, which needs the room (Leo). The account page has its own links, the sign-up form a sentence. */
const LEGAL_ON = ["/", "/saved", "/my-events", "/plans", "/terms", "/privacy", "/sign-in"];

/** On the full-screen map the sources lie in its corner, until a panel opens there. */
const OVER_THE_MAP =
  "group-has-[.map-page]/shell:fixed group-has-[.map-page]/shell:bottom-[calc(4.5rem+env(safe-area-inset-bottom))] group-has-[.map-page]/shell:left-2 group-has-[.map-page]/shell:mt-0 group-has-[.map-page]/shell:flex-nowrap group-has-[.map-page]/shell:rounded-full group-has-[.map-page]/shell:bg-overlay group-has-[.map-page]/shell:shadow-md group-has-[.map-page]/shell:md:bottom-2 group-has-[.event-sheet]/shell:hidden";

/**
 * Shared frame for every page: brand and account on top. The main pages are tabs at the bottom on a phone,
 * in the header on a computer. On a phone the map (.map-page) takes the header's place, and the form of an event
 * (.step-form) that of the header and the tabs: it has its own way back and out.
 */
export default function AppShell() {
  const t = useMessages();
  const { pathname } = useLocation();
  const town = readTownPath(pathname) !== null;
  const credits = SOURCES_ON.includes(pathname) || town;
  const legal = LEGAL_ON.includes(pathname) || town;
  return (
    <div className="group/shell flex min-h-dvh flex-col">
      <header className="mx-auto grid w-full max-w-6xl grid-cols-[minmax(0,1fr)_auto] items-center gap-4 px-4 pt-[max(1rem,env(safe-area-inset-top))] group-has-[.map-page]/shell:max-md:hidden group-has-[.step-form]/shell:max-md:hidden md:grid-cols-[1fr_auto_1fr] md:px-6 md:pb-4">
        {/* The logo always leads back to the start: the empty search bar. */}
        <Link to="/" viewTransition className="flex min-w-0 items-center gap-2.5 justify-self-start rounded-field">
          <BrandMark className="size-7 shrink-0" />
          {/* On a tablet the five tabs need its place: the logo is enough. */}
          <span className="truncate text-lg font-extrabold tracking-tight md:max-lg:sr-only">{t.appName}</span>
        </Link>
        {/* A little to the right of the middle: the logo is much wider than the account button. */}
        <nav aria-label={t.appName} className="hidden md:block lg:ml-16">
          <Tabs
            listClass="flex gap-1"
            tabClass="flex items-center gap-2 rounded-full px-2.5 py-2.5 lg:px-4 transition-colors"
            activeClass="bg-accent-soft"
            iconClass="size-5"
          />
        </nav>
        <div className="justify-self-end">
          <AccountMenu />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col px-4 pt-3 pb-28 group-has-[.step-form]/shell:max-md:pb-24 md:px-6 md:pt-2 md:pb-12">
        {/* However short the page is, the sources stay at the bottom. */}
        <div className="flex-1">
          <Outlet />
        </div>
        {(credits || legal) && (
          <footer className={`mt-10 flex flex-wrap items-center justify-center ${OVER_THE_MAP}`}>
            {credits && <SourcesPanel />}
            {legal && <LegalLinks />}
          </footer>
        )}
      </main>

      <nav
        aria-label={t.appName}
        className="fixed inset-x-0 bottom-0 z-10 border-t border-separator bg-background pb-[env(safe-area-inset-bottom)] group-has-[.step-form]/shell:hidden md:hidden"
      >
        <Tabs
          listClass="grid h-16 grid-cols-5"
          tabClass="flex h-full flex-col items-center justify-center gap-0.5 text-xs transition-colors"
          iconClass="size-6"
        />
      </nav>
    </div>
  );
}

type TabsProps = { listClass: string; tabClass: string; activeClass?: string; iconClass: string };

/**
 * Events, Map, My events (what the person publishes), Saved, Pricing (for everyone: who has no account must know Pro exists). Events and Map bring back the last search (place and
 * dates), so changing tab never loses it. The tapped tab lights up at once, and the code of every tab is downloaded in
 * advance (prefetch), so only the data of a page never seen is waited for.
 */
function Tabs({ listClass, tabClass, activeClass = "", iconClass }: TabsProps) {
  const t = useMessages();
  const lastSearch = useLastSearch();
  const here = useLocation().pathname;
  const page = usePageLoading()?.pathname ?? here;
  const tabs = [
    { path: "/", to: `/${lastSearch}`, label: t.tabs.events, Icon: ListIcon },
    { path: "/map", to: `/map${lastSearch}`, label: t.tabs.map, Icon: PinIcon },
    { path: "/my-events", to: "/my-events", label: t.tabs.myEvents, Icon: CalendarIcon },
    { path: "/saved", to: "/saved", label: t.tabs.saved, Icon: HeartIcon },
    { path: "/plans", to: "/plans", label: t.tabs.plans, Icon: TagIcon },
  ];
  return (
    <ul className={listClass}>
      {tabs.map(({ path, to, label, Icon }) => (
        <li key={label}>
          <NavLink
            to={to}
            end={to !== "/my-events"}
            // The plans ask the server who is looking: only when someone is about to open them, not on every page.
            prefetch={path === "/plans" ? "intent" : "render"}
            className={
              `${tabClass} ${page === path || (path !== "/" && page.startsWith(`${path}/`)) ? `font-bold text-accent-soft-foreground ${activeClass}` : "font-medium text-muted hover:text-foreground"}`
            }
          >
            <Icon className={iconClass} />
            <span>{label}</span>
          </NavLink>
        </li>
      ))}
    </ul>
  );
}
