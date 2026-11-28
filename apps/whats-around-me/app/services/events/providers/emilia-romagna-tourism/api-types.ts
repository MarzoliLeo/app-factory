// Shapes returned by the Emilia-Romagna Tourism open data API (only the fields we use).
// Spec: https://github.com/APT-Servizi/openapi-ert

export interface ErtEventsPage {
  data: ErtEvent[];
  links: { next: string | null };
}

export interface ErtEvent {
  id: number;
  permalink: string;
  /** 1 when the event is over. */
  scaduto: number;
  /** 1 when published. */
  status: number;
  title: string;
  subtitle?: string | null;
  excerpt?: string | null;
  category?: ErtTaxonomyTerm[];
  target?: ErtTaxonomyTerm[];
  locations?: ErtLocation[];
  times?: { friendly_text?: string | null };
  dates: { from: string; to: string; dates?: string[] };
}

export interface ErtTaxonomyTerm {
  id: number;
  name: string;
}

export interface ErtLocation {
  title?: string;
  city?: string;
  address?: string;
  number?: string;
  lat?: number | null;
  lng?: number | null;
}
