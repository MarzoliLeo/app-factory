import type { ErtEvent } from "./api-types";

/**
 * The source writes every event in Italian and translates most of them (122 of 137 in English, December 2026),
 * under the same id. We always start from the Italian feed, which has every event, and replace the texts with the
 * translation when there is one: title, subtitle, excerpt, opening hours, and the link to the page in that language.
 * Dates, places, pictures and categories stay those of the Italian feed.
 */
export function withTranslation(original: ErtEvent, translation: ErtEvent | undefined): ErtEvent {
  if (!translation) return original;
  const friendlyText = filled(translation.times?.friendly_text);
  return {
    ...original,
    title: filled(translation.title) ?? original.title,
    subtitle: filled(translation.subtitle) ?? original.subtitle,
    excerpt: filled(translation.excerpt) ?? original.excerpt,
    permalink: filled(translation.permalink) ?? original.permalink,
    times: friendlyText ? { ...original.times, friendly_text: friendlyText } : original.times,
  };
}

function filled(text: string | null | undefined): string | null {
  return text && text.trim().length > 0 ? text : null;
}
