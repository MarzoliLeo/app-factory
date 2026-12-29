/** A legal page: loaded only by the pages that show it, never with the rest of the texts. */
export interface LegalText {
  title: string;
  /** What matters, in a few plain words. */
  summary: string;
  sections: { title: string; paragraphs?: string[]; points?: string[]; after?: string }[];
}
