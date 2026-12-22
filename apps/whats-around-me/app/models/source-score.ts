/** What we measure of a source; null when there is not enough to say. Shares go from 0 to 1. */
export interface SourceMeasures {
  /** Events in the search now. */
  events: number;
  opened: number;
  /** Saved, website and directions together. */
  actions: number;
  newPerMonth: number | null;
  /** Events no other source has. */
  uniqueShare: number;
  /** 0: one kind of event only; 1: all kinds in equal parts. */
  variety: number;
  placeShare: number;
  timesShare: number;
  descriptionShare: number;
  priceShare: number;
  /** Median days between today and the start of the events still to come. */
  daysAhead: number | null;
  importsOkShare: number | null;
  daysSinceNew: number | null;
}

/** Each from 0 to 100; null when it cannot be judged yet. */
export interface SourceScore {
  interest: number | null;
  contribution: number | null;
  quality: number | null;
  reliability: number | null;
  total: number | null;
  verdict: "keep" | "watch" | "reconsider" | "too-early";
}

/** Days of openings and saves looked at: two months, so a slow week does not condemn a source. */
export const INTEREST_DAYS = 60;
/** With fewer openings the interest is chance. */
export const MIN_OPENED = 100;

/** Decided with Leo on 2026-12-22; to be corrected after two months of real data (docs/source-benchmark.md). */
const WEIGHTS = { interest: 40, contribution: 25, quality: 20, reliability: 15 };
const KEEP_FROM = 60;
const WATCH_FROM = 35;

/** The values that already deserve full marks. */
const FULL = { openedPer100Events: 100, actionsPer100Opened: 30, newPerMonth: 100, variety: 0.75, daysAhead: 14 };
/** Days without new events: no loss up to the first, nothing left from the second. */
const FRESH_DAYS = 2;
const STALE_DAYS = 14;

export function scoreOf(measures: SourceMeasures): SourceScore {
  const { events, opened, actions } = measures;
  const parts = {
    interest: opened < MIN_OPENED || events === 0 ? null : average([upTo((opened / events) * 100, FULL.openedPer100Events), upTo((actions / opened) * 100, FULL.actionsPer100Opened)]),
    contribution: events === 0 ? null : average([upTo(measures.newPerMonth, FULL.newPerMonth), measures.uniqueShare, upTo(measures.variety, FULL.variety)]),
    quality: events === 0 ? null : average([measures.placeShare, measures.timesShare, measures.descriptionShare, measures.priceShare, upTo(measures.daysAhead, FULL.daysAhead)]),
    reliability: average([measures.importsOkShare, freshness(measures.daysSinceNew)]),
  };
  const total = weighted(parts);
  return { ...parts, total, verdict: verdictOf(total) };
}

type Parts = Record<keyof typeof WEIGHTS, number | null>;

/** Null as long as one part is missing: a vote on half of the question would look like a whole one. */
function weighted(parts: Parts): number | null {
  let total = 0;
  for (const part of Object.keys(WEIGHTS) as (keyof Parts)[]) {
    const value = parts[part];
    if (value === null) return null;
    total += (value * WEIGHTS[part]) / 100;
  }
  return Math.round(total);
}

function verdictOf(total: number | null): SourceScore["verdict"] {
  if (total === null) return "too-early";
  if (total >= KEEP_FROM) return "keep";
  return total >= WATCH_FROM ? "watch" : "reconsider";
}

const upTo = (value: number | null, full: number) => (value === null ? null : Math.min(1, value / full));

function freshness(daysSinceNew: number | null): number | null {
  if (daysSinceNew === null) return null;
  return Math.min(1, Math.max(0, (STALE_DAYS - daysSinceNew) / (STALE_DAYS - FRESH_DAYS)));
}

/** From 0 to 100, over what is known. */
function average(values: (number | null)[]): number | null {
  const known = values.filter((value) => value !== null);
  return known.length === 0 ? null : Math.round((known.reduce((sum, value) => sum + value, 0) / known.length) * 100);
}
