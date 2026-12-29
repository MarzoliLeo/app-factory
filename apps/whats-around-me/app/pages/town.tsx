import { data, Link, type ShouldRevalidateFunctionArgs } from "react-router";

import type { Route } from "./+types/town";
import { cloudflareContext } from "../../server/cloudflare-context";
import { EventCard } from "../components/events/event-card/event-card";
import { EventDetails } from "../components/events/event-details/event-details";
import { LocationSearch } from "../components/search/location-search";
import { ButtonLink } from "../components/ui/button-link";
import { cardGrid } from "../components/ui/card-grid";
import { chip } from "../components/ui/chip";
import { onlyOpensEvent, useOpenEvent } from "../hooks/use-open-event";
import { formatDayRange, formatList } from "../i18n/format";
import { localeCookie } from "../i18n/locale-cookie";
import { LOCALES, messages, type Locale } from "../i18n/messages";
import { dayIn } from "../models/time-zone";
import { filterOf, neighboursOf, rangeOf, readTownPath, TOPICS, townPath } from "../models/town-page";
import { getCurrentUser } from "../services/auth/current-user";
import { createAuthService, createSavedEventRepository, createTownEvents } from "../services/container";
import { visitorTimeZone } from "../services/visitor-time-zone";

const NEIGHBOURS = 6;

/**
 * A page of a town, made to be found on Google: "Eventi a Lugano questo weekend". Everyone gets the same events,
 * Google included, and opening it costs none of the plan's places.
 */
export async function loader({ request, context }: Route.LoaderArgs) {
  const cloudflare = context.get(cloudflareContext);
  const { env } = cloudflare;
  const { pathname } = new URL(request.url);
  const page = readTownPath(pathname);
  if (!page) throw data(null, { status: 404 });
  const { locale, town, topic } = page;
  const range = rangeOf(topic, dayIn(new Date(), visitorTimeZone(cloudflare, request)));
  const user = await getCurrentUser(createAuthService(env, request), request);
  const [found, savedIds] = await Promise.all([
    createTownEvents(env).find(town, topic, range, locale),
    user ? createSavedEventRepository(env).savedIds(user.id) : ([] as string[]),
  ]);
  const answer = { ...found, savedIds, locale, town, topic, range, siteUrl: env.SITE_URL };
  // Whoever arrives from Google goes on in the language of the page, unless they chose one before.
  const chosen = await localeCookie.parse(request.headers.get("Cookie"));
  return data(answer, { headers: chosen ? {} : { "Set-Cookie": await localeCookie.serialize(locale) } });
}

export function shouldRevalidate(args: ShouldRevalidateFunctionArgs) {
  return args.formAction === "/saved" || onlyOpensEvent(args) ? false : args.defaultShouldRevalidate;
}

export function meta({ loaderData }: Route.MetaArgs) {
  if (!loaderData) return [{ title: "What's around me?" }];
  const { town, topic, locale, siteUrl, worthShowing } = loaderData;
  const title = `${messages[locale].towns.title[topic](town.name[locale])} | What's around me?`;
  const description = introduction(loaderData);
  const address = siteUrl + townPath(locale, town, topic);
  return [
    { title },
    { name: "description", content: description },
    { tagName: "link", rel: "canonical", href: address },
    ...LOCALES.map((other) => ({ tagName: "link", rel: "alternate", hrefLang: other, href: siteUrl + townPath(other, town, topic) })),
    { property: "og:title", content: title },
    { property: "og:description", content: description },
    { property: "og:url", content: address },
    ...(worthShowing ? [] : [{ name: "robots", content: "noindex, follow" }]),
  ];
}

type PageData = Route.ComponentProps["loaderData"];

function introduction({ total, town, locale, range, categories }: Pick<PageData, "total" | "town" | "locale" | "range" | "categories">): string {
  const t = messages[locale];
  const name = town.name[locale];
  if (total === 0) return t.towns.none(name);
  const kinds = formatList(categories.map((category) => t.filter.choices[category].toLowerCase()), locale);
  return t.towns.intro(total, name, formatDayRange(range.from, range.to, locale), kinds);
}

export default function TownPage({ loaderData }: Route.ComponentProps) {
  const { events, total, savedIds, locale, town, topic, range } = loaderData;
  const t = messages[locale].towns;
  const name = town.name[locale];
  const { openEvent, closeEvent } = useOpenEvent(events);
  const dated = topic === "today" || topic === "weekend";
  return (
    <div className="grid grid-cols-[minmax(0,1fr)] gap-4">
      <LocationSearch key={town.slug} defaultValue={name} chosenRange={dated ? range : null} />
      <header className="animate-fade-in grid max-w-2xl gap-2 pt-1">
        <h1 className="text-[1.625rem] leading-tight font-extrabold tracking-tight text-balance md:text-[2rem]">{t.title[topic](name)}</h1>
        <p className="text-muted">{introduction(loaderData)}</p>
      </header>
      <div className={cardGrid}>
        {events.map((event, index) => (
          <EventCard key={event.id} event={event} day={event.nextDay} index={index} saved={savedIds.includes(event.id)} showEnd={event.ongoing} />
        ))}
      </div>
      {total > events.length && (
        <ButtonLink to={searchAddress(loaderData)} variant="secondary" size="lg" fullWidth className="mt-2 md:w-auto md:justify-self-start">
          {t.seeAll(name)}
        </ButtonLink>
      )}
      <Links title={t.inTown(name)} links={TOPICS.filter((other) => other !== topic).map((other) => [t.topics[other], townPath(locale, town, other)])} />
      <Links title={t.near(name)} links={neighboursOf(town, NEIGHBOURS).map((other) => [other.name[locale], townPath(locale, other, dated ? topic : "all")])} />
      <EventDetails event={openEvent} saved={openEvent !== null && savedIds.includes(openEvent.id)} onClose={closeEvent} />
    </div>
  );
}

/** The search of the app with the same place, days and kind. */
function searchAddress({ town, topic, range, locale }: { town: PageData["town"]; topic: PageData["topic"]; range: PageData["range"]; locale: Locale }): string {
  const params = new URLSearchParams({ q: town.name[locale] });
  if (topic === "today" || topic === "weekend") {
    params.set("from", range.from);
    params.set("to", range.to);
  }
  const kind = filterOf(topic);
  if (kind) params.set("kind", kind);
  return `/?${params}`;
}

function Links({ title, links }: { title: string; links: [string, string][] }) {
  return (
    <nav aria-label={title} className="mt-4 grid gap-3">
      <h2 className="text-lg font-bold tracking-tight">{title}</h2>
      <ul className="flex flex-wrap gap-2">
        {links.map(([label, to]) => (
          <li key={to}>
            <Link to={to} className={chip}>
              {label}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
