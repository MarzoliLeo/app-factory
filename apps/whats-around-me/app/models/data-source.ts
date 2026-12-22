/** In the order the page of the sources shows them. */
export const SOURCE_AREAS = ["emilia-romagna", "ticino", "lombardy"] as const;
export type SourceArea = (typeof SOURCE_AREAS)[number];

/** A service we take information from, credited in the "Sources" panel as its licence requires. */
export interface DataSource {
  id: string;
  name: string;
  url: string;
  licence: string;
  licenceUrl: string;
  /** What we use it for; the label is translated in app/i18n. */
  usedFor: "events" | "places";
  /** Where its events are: sources are compared only with others of the same area. */
  area?: SourceArea;
  /** The source gives the day an event is on the calendar, never how long it lasts. */
  startDayOnly?: true;
  /** Its terms forbid changing the contents: the event page does not say that we adapted them. */
  publishedAsIs?: true;
}

/** Add a line here whenever a new source goes live: the search shows its licence on each event. */
export const DATA_SOURCES: DataSource[] = [
  {
    id: "emilia-romagna-tourism",
    name: "Emilia-Romagna Turismo",
    url: "https://github.com/APT-Servizi/openapi-ert",
    licence: "CC BY 4.0",
    licenceUrl: "https://creativecommons.org/licenses/by/4.0/",
    usedFor: "events",
    area: "emilia-romagna",
  },
  {
    // Before "municipium", which its names also begin with.
    id: "municipium-lombardy",
    name: "Comuni della Lombardia",
    url: "https://creativecommons.org/licenses/by/4.0/",
    licence: "CC BY 4.0",
    licenceUrl: "https://creativecommons.org/licenses/by/4.0/",
    usedFor: "events",
    area: "lombardy",
  },
  {
    id: "municipium",
    name: "Comuni dell'Emilia-Romagna",
    url: "https://creativecommons.org/licenses/by/4.0/",
    licence: "CC BY 4.0",
    licenceUrl: "https://creativecommons.org/licenses/by/4.0/",
    usedFor: "events",
    area: "emilia-romagna",
  },
  {
    id: "regional-fairs",
    name: "Regione Emilia-Romagna, fiere su aree pubbliche",
    url: "https://wwwservizi.regione.emilia-romagna.it/sagre/",
    licence: "CC BY 4.0",
    licenceUrl: "https://creativecommons.org/licenses/by/4.0/",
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
 * The source an event comes from, by the name of its provider. Providers that share a licence share an entry:
 * "municipium-forli" is under "municipium", "municipium-lombardy-monza" under "municipium-lombardy".
 */
export function eventDataSource(provider: string): DataSource | undefined {
  return DATA_SOURCES.find(({ id }) => provider === id || provider.startsWith(`${id}-`));
}

export function startDayOnly(provider: string): boolean {
  return eventDataSource(provider)?.startDayOnly === true;
}
