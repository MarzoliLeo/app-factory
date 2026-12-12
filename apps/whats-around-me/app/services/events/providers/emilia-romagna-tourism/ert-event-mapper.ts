import type { Event, EventCategory, EventImage, SuggestedCompany } from "../../../../models/event";
import type { ErtAttachment, ErtEvent, ErtLocation } from "./api-types";

/** Translates one Emilia-Romagna Tourism event into our Event model. Pure: no I/O. */
export class ErtEventMapper {
  static readonly PROVIDER = "emilia-romagna-tourism";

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

  /** A list of exactly two days this far apart is the start and end of a continuous event, not two dates. */
  private static readonly MAX_GAP_BETWEEN_TWO_DATES = 14;

  /**
   * The days the event is on, or an empty list for a continuous event.
   * The source sometimes lists only the first and last day of an event that runs every day in between
   * ("Forlì che brilla", 8 December – 6 January): read that as continuous, otherwise it would never show up
   * between the two dates.
   */
  static scheduledDays(dates: ErtEvent["dates"]): string[] {
    const days = dates.dates ?? [];
    const onlyEnds = days.length === 2 && days[0] === dates.from && days[1] === dates.to;
    if (onlyEnds && daysBetween(dates.from, dates.to) > ErtEventMapper.MAX_GAP_BETWEEN_TWO_DATES) return [];
    return days;
  }

  toEvent(raw: ErtEvent, location: ErtLocation & { lat: number; lng: number }): Event {
    return {
      id: `${ErtEventMapper.PROVIDER}:${raw.id}`,
      title: raw.title.trim(),
      description: plainText(raw.subtitle) ?? plainText(raw.excerpt),
      category: this.category(raw),
      firstDay: raw.dates.from,
      lastDay: raw.dates.to || raw.dates.from,
      days: ErtEventMapper.scheduledDays(raw.dates),
      openingHours: plainText(raw.times?.friendly_text),
      venueName: plainText(location.title),
      address: plainText([location.address, location.number, location.city].filter(Boolean).join(" ")),
      latitude: location.lat,
      longitude: location.lng,
      edition: ErtEventMapper.parseEdition(raw.title),
      suggestedCompany: this.company(raw),
      image: ErtEventMapper.cover(raw.attachments ?? []),
      source: { provider: ErtEventMapper.PROVIDER, url: raw.permalink },
    };
  }

  /** The picture marked as primary, otherwise the first one. Only web addresses over https. */
  static cover(attachments: ErtAttachment[]): EventImage | null {
    const pictures = attachments.filter((picture) => picture.url?.startsWith("https://"));
    const cover = pictures.find((picture) => picture.is_primary === 1) ?? pictures[0];
    if (!cover) return null;
    return {
      url: cover.url,
      width: cover.width ?? null,
      height: cover.height ?? null,
      credit: plainText(cover.copyright),
      licence: plainText(cover.license),
      licenceUrl: cover.license_url?.startsWith("http") ? cover.license_url : null,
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

function daysBetween(from: string, to: string): number {
  return (Date.parse(to) - Date.parse(from)) / (24 * 60 * 60 * 1000);
}

/** Strips HTML tags and extra whitespace; null for empty text. */
function plainText(text: string | null | undefined): string | null {
  const plain = (text ?? "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
  return plain.length > 0 ? plain : null;
}
