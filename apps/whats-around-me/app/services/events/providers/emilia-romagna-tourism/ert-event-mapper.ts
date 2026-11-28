import type { Event, EventCategory, SuggestedCompany } from "../../../../models/event";
import type { ErtEvent, ErtLocation } from "./api-types";

/** Translates one Emilia-Romagna Tourism event into our Event model. Pure: no I/O. */
export class ErtEventMapper {
  static readonly PROVIDER = "emilia-romagna-tourism";
  private static readonly ATTRIBUTION = "Emilia-Romagna Turismo (CC BY 4.0)";

  /** Category ids from GET /events/categories, in order of precedence when an event has several. */
  private static readonly CATEGORY_BY_ID: ReadonlyArray<[number, EventCategory]> = [
    [1013, "food-festival"], // Eventi enogastronomici
    [1008, "fair"], // Fiere & Congressi
    [1009, "fair"], // Mercatini e Mostre Mercato
    [1011, "music"], // Musica
    [1016, "theatre"], // Opera, teatro e danza
    [1001, "film"], // Cinema
    [1010, "art"], // Mostre ed Arte
    [1014, "sport"], // Eventi sportivi
    [50047, "family"], // Per famiglie
    [1002, "celebration"], // Spettacoli di strada e tradizioni
    [50046, "celebration"], // Natale / Mercati di Natale
    [50045, "celebration"], // Festival
  ];

  /** Target ids: 6001 Famiglia, 6002 Amici/Solo, 6003 Coppia. */
  private static readonly COMPANY_BY_TARGET: Readonly<Record<number, SuggestedCompany[]>> = {
    6001: ["family"],
    6002: ["friends", "solo"],
    6003: ["couple"],
  };

  /** "51ª Fiera del Formaggio" → 51. Only a leading ordinal counts, so dates like "2 agosto" are ignored. */
  static parseEdition(title: string): number | null {
    const match = title.trim().match(/^(\d{1,3})\s*[ªº°a]\s/i);
    return match ? Number(match[1]) : null;
  }

  toEvent(raw: ErtEvent, location: ErtLocation & { lat: number; lng: number }): Event {
    return {
      id: `${ErtEventMapper.PROVIDER}:${raw.id}`,
      title: raw.title.trim(),
      description: plainText(raw.subtitle) ?? plainText(raw.excerpt),
      category: this.category(raw),
      firstDay: raw.dates.from,
      lastDay: raw.dates.to || raw.dates.from,
      days: raw.dates.dates ?? [],
      openingHours: plainText(raw.times?.friendly_text),
      venueName: plainText(location.title),
      address: plainText([location.address, location.number, location.city].filter(Boolean).join(" ")),
      latitude: location.lat,
      longitude: location.lng,
      edition: ErtEventMapper.parseEdition(raw.title),
      suggestedCompany: this.company(raw),
      source: { provider: ErtEventMapper.PROVIDER, url: raw.permalink, attribution: ErtEventMapper.ATTRIBUTION },
    };
  }

  private category(raw: ErtEvent): EventCategory {
    const ids = new Set((raw.category ?? []).map((term) => term.id));
    return ErtEventMapper.CATEGORY_BY_ID.find(([id]) => ids.has(id))?.[1] ?? "other";
  }

  private company(raw: ErtEvent): SuggestedCompany[] {
    const company = (raw.target ?? []).flatMap((term) => ErtEventMapper.COMPANY_BY_TARGET[term.id] ?? []);
    return company.length > 0 ? [...new Set(company)] : ["everyone"];
  }
}

/** Strips HTML tags and extra whitespace; null for empty text. */
function plainText(text: string | null | undefined): string | null {
  const plain = (text ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return plain.length > 0 ? plain : null;
}
