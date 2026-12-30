/**
 * The guide of the empty search bar. For who never searched, the hint is typed under it and the bar lights up while its
 * own question is typed. For everyone, once a place is written the magnifying glass sparkles. Seconds from the opening of the page.
 */
export const GUIDE_STEPS = {
  hint: { start: 0.8, lasts: 2.8 },
  /** The light of the bar starts with it: .guide-light in styles/animations.css. */
  question: { start: 3.8, lasts: 0.7 },
};

/** From how many letters the text can be a place. */
export const PLACE_LETTERS = 2;

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

/** Whether this browser already made a search, from a Cookie header. */
export function guideDone(cookies: string | null): boolean {
  return /(?:^|;\s*)guide=done(?:;|$)/.test(cookies ?? "");
}

/** Remembers it for a year. It is written in the browser and read on the server, so the first HTML is right already. */
export function guideDoneCookie(secure: boolean): string {
  return `guide=done; Path=/; Max-Age=${ONE_YEAR_SECONDS}; SameSite=Lax${secure ? "; Secure" : ""}`;
}
