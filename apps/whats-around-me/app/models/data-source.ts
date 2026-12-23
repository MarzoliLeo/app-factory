/** In the order the page of the sources shows them. */
export const SOURCE_AREAS = [
  "emilia-romagna",
  "ticino",
  "lombardy",
  "trentino-south-tyrol",
  "veneto",
  "friuli-venezia-giulia",
  "piedmont",
  "liguria",
  "aosta-valley",
  "switzerland",
] as const;
/** "switzerland" is the rest of the country, without Ticino. */
export type SourceArea = (typeof SOURCE_AREAS)[number];

/** A service we take information from, credited in the "Sources" panel as its licence requires. */
export interface DataSource {
  id: string;
  name: string;
  url: string;
  licence: string;
  licenceUrl: string;
  /** The names its importers begin with, when it is more than its id: many towns share an entry. */
  providers?: readonly string[];
  /** What we use it for; the label is translated in app/i18n. */
  usedFor: "events" | "places";
  /** Where its events are: sources are compared only with others of the same area. */
  area?: SourceArea;
  /** The source gives the day an event is on the calendar, never how long it lasts. */
  startDayOnly?: true;
  /** Its terms forbid changing the contents: the event page does not say that we adapted them. */
  publishedAsIs?: true;
}

const CC_BY = { licence: "CC BY 4.0", licenceUrl: "https://creativecommons.org/licenses/by/4.0/" } as const;

/** The towns of one area, whatever platform their websites run on: one licence, credited once. */
function towns(area: SourceArea, name: string, ...providers: string[]): DataSource {
  return { id: `towns-${area}`, name, url: CC_BY.licenceUrl, ...CC_BY, providers, usedFor: "events", area };
}

/** Add a line here whenever a new source goes live: the search shows its licence on each event. */
export const DATA_SOURCES: DataSource[] = [
  {
    id: "emilia-romagna-tourism",
    name: "Emilia-Romagna Turismo",
    url: "https://github.com/APT-Servizi/openapi-ert",
    ...CC_BY,
    usedFor: "events",
    area: "emilia-romagna",
  },
  towns("emilia-romagna", "Comuni dell'Emilia-Romagna", "municipium", "opencity-emilia-romagna", "town-emilia-romagna"),
  towns("lombardy", "Comuni della Lombardia", "municipium-lombardy", "town-lombardy"),
  towns("trentino-south-tyrol", "Comuni del Trentino", "opencity-trentino", "municipium-trentino"),
  towns("veneto", "Comuni del Veneto", "opencity-veneto", "municipium-veneto", "town-veneto"),
  towns("friuli-venezia-giulia", "Comuni del Friuli-Venezia Giulia", "opencity-friuli-venezia-giulia", "municipium-friuli-venezia-giulia", "town-friuli-venezia-giulia"),
  towns("piedmont", "Comuni del Piemonte", "opencity-piedmont", "municipium-piedmont", "town-piedmont"),
  towns("liguria", "Comuni della Liguria", "opencity-liguria", "municipium-liguria", "town-liguria"),
  towns("aosta-valley", "Comuni della Valle d'Aosta", "municipium-aosta-valley", "town-aosta-valley"),
  {
    id: "open-data-hub",
    name: "Open Data Hub Südtirol – Alto Adige",
    url: "https://opendatahub.com",
    licence: "CC0 1.0",
    licenceUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
    usedFor: "events",
    area: "trentino-south-tyrol",
  },
  {
    id: "regional-fairs",
    name: "Regione Emilia-Romagna, fiere su aree pubbliche",
    url: "https://wwwservizi.regione.emilia-romagna.it/sagre/",
    ...CC_BY,
    usedFor: "events",
    area: "emilia-romagna",
    startDayOnly: true,
  },
  {
    id: "lombardy-fairs",
    name: "Regione Lombardia, sagre e fiere su area pubblica",
    url: "https://www.dati.lombardia.it/d/hs8z-dcey",
    licence: "CC0 1.0",
    licenceUrl: "https://creativecommons.org/publicdomain/zero/1.0/",
    usedFor: "events",
    area: "lombardy",
  },
  {
    id: "ticino-cultural-agenda",
    name: "Agenda culturale, Osservatorio culturale del Cantone Ticino",
    url: "https://www.ti.ch/agendaculturale",
    licence: "CC BY-SA 4.0",
    licenceUrl: "https://creativecommons.org/licenses/by-sa/4.0/",
    usedFor: "events",
    area: "ticino",
  },
  {
    // No open licence: its terms (§ 18) let the events be shown as they are.
    id: "eventfrog",
    name: "Eventfrog",
    url: "https://eventfrog.ch",
    licence: "AGB § 18",
    licenceUrl: "https://eventfrog.ch/en/agb.html",
    usedFor: "events",
    area: "ticino",
    publishedAsIs: true,
  },
  {
    id: "eventfrog-switzerland",
    name: "Eventfrog",
    url: "https://eventfrog.ch",
    licence: "AGB § 18",
    licenceUrl: "https://eventfrog.ch/en/agb.html",
    usedFor: "events",
    area: "switzerland",
    publishedAsIs: true,
  },
  {
    // The centres of the towns of Ticino. "©swisstopo" is the wording its terms ask for.
    id: "swisstopo",
    name: "©swisstopo",
    url: "https://www.swisstopo.admin.ch/it",
    licence: "Open Government Data",
    licenceUrl: "https://www.swisstopo.admin.ch/en/terms-of-use-free-geodata-and-geoservices",
    usedFor: "places",
  },
  {
    id: "openstreetmap",
    name: "© OpenStreetMap contributors (Photon, Nominatim)",
    url: "https://www.openstreetmap.org/copyright",
    licence: "ODbL",
    licenceUrl: "https://opendatacommons.org/licenses/odbl/",
    usedFor: "places",
  },
];

/**
 * The source an event comes from, by the name of its provider. The longest beginning wins: "municipium-lombardy-monza"
 * is one of the towns of Lombardy, "municipium-forli" one of those of Emilia-Romagna.
 */
export function eventDataSource(provider: string): DataSource | undefined {
  return matching(provider)?.source;
}

/** "town-piedmont-san-mauro" → "San Mauro": what follows the beginning shared by the towns of the same source. */
export function providerTown(provider: string): string {
  const town = provider.slice((matching(provider)?.length ?? -1) + 1);
  return town.replace(/(^|-)(\p{L})/gu, (_, dash: string, letter: string) => (dash ? " " : "") + letter.toUpperCase());
}

function matching(provider: string): { source: DataSource; length: number } | undefined {
  let found: { source: DataSource; length: number } | undefined;
  for (const source of DATA_SOURCES) {
    for (const start of source.providers ?? [source.id]) {
      const matches = provider === start || provider.startsWith(`${start}-`);
      if (matches && start.length > (found?.length ?? 0)) found = { source, length: start.length };
    }
  }
  return found;
}

export function startDayOnly(provider: string): boolean {
  return eventDataSource(provider)?.startDayOnly === true;
}
