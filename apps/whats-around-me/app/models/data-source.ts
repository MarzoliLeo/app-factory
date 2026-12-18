/** A service we take information from, credited in the "Sources" panel as its licence requires. */
export interface DataSource {
  id: string;
  name: string;
  url: string;
  licence: string;
  licenceUrl: string;
  /** What we use it for; the label is translated in app/i18n. */
  usedFor: "events" | "places";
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
  },
  {
    id: "municipium",
    name: "Comuni dell'Emilia-Romagna",
    url: "https://creativecommons.org/licenses/by/4.0/",
    licence: "CC BY 4.0",
    licenceUrl: "https://creativecommons.org/licenses/by/4.0/",
    usedFor: "events",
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
 * "municipium-forli" is under "municipium".
 */
export function eventDataSource(provider: string): DataSource | undefined {
  return DATA_SOURCES.find(({ id }) => provider === id || provider.startsWith(`${id}-`));
}
