/** A service we take information from, credited in the "Sources" panel as its licence requires. */
export interface DataSource {
  id: string;
  name: string;
  url: string;
  licence: string;
  /** What we use it for; the label is translated in app/i18n. */
  usedFor: "events" | "places";
}

/** Add a line here whenever a new source goes live. */
export const DATA_SOURCES: DataSource[] = [
  {
    id: "emilia-romagna-tourism",
    name: "Emilia-Romagna Turismo",
    url: "https://emiliaromagnaturismo.it/en/open-data",
    licence: "CC BY 4.0",
    usedFor: "events",
  },
  {
    id: "openstreetmap",
    name: "© OpenStreetMap contributors (Photon, Nominatim)",
    url: "https://www.openstreetmap.org/copyright",
    licence: "ODbL",
    usedFor: "places",
  },
];
