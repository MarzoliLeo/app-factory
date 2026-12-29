import { and, gte, isNull, lte, not, like } from "drizzle-orm";

import { LOCALES } from "../../i18n/messages";
import { defaultRange } from "../../models/day-range";
import type { Coordinates } from "../../models/location";
import { MIN_EVENTS, TOWN_RADIUS_KM, townPath } from "../../models/town-page";
import { TOWNS, type Town } from "../../models/towns";
import type { Database } from "../database/database";
import { event } from "../database/schema";
import { boxAround, distanceKm } from "../geo/distance";

/** The list of pages we ask Google to show: the towns with enough events, in every language. */
export class Sitemap {
  constructor(
    private readonly db: Database,
    private readonly siteUrl: string,
  ) {}

  async write(today: string): Promise<string> {
    const { from, to } = defaultRange(today);
    const places = await this.db
      .select({ latitude: event.latitude, longitude: event.longitude })
      .from(event)
      // The same events that make a page worth showing (TownEvents).
      .where(and(isNull(event.duplicateOf), not(event.adultsOnly), not(like(event.source, "eventfrog%")), gte(event.lastDay, from), lte(event.firstDay, to)));
    const pages = TOWNS.filter((town) => hasEnough(town, places)).flatMap((town) => LOCALES.map((locale) => this.entry(town, locale)));
    const home = `<url><loc>${this.siteUrl}/</loc></url>`;
    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${[home, ...pages].join("\n")}\n</urlset>\n`;
  }

  private entry(town: Town, locale: (typeof LOCALES)[number]): string {
    const others = LOCALES.map((other) => `<xhtml:link rel="alternate" hreflang="${other}" href="${this.siteUrl}${townPath(other, town)}"/>`);
    return `<url><loc>${this.siteUrl}${townPath(locale, town)}</loc>${others.join("")}</url>`;
  }
}

/** The box first: exact distances only for the few events near the town. */
function hasEnough(town: Town, places: Coordinates[]): boolean {
  const { south, north, west, east } = boxAround(town, TOWN_RADIUS_KM);
  let found = 0;
  for (const place of places) {
    if (place.latitude < south || place.latitude > north || place.longitude < west || place.longitude > east) continue;
    if (distanceKm(town, place) <= TOWN_RADIUS_KM && ++found === MIN_EVENTS) return true;
  }
  return false;
}
