// What each plan gives. The one place with these numbers: the server applies them, the pages show them.

export type Plan = "anonymous" | "free" | "trial" | "pro";

export interface PlanLimits {
  /** Different places someone can search in PLACE_WINDOW_HOURS. */
  places: number;
  /** Events shown for each search. */
  eventsPerSearch: number;
  /** Events someone can send in a calendar month. */
  eventsPerMonth: number;
  /** Events someone can feature: in a calendar month, or in the whole trial. */
  featured: number;
  /** How many times their own events were opened and saved. */
  statistics: boolean;
}

const UNLIMITED = Number.POSITIVE_INFINITY;

export const PLAN_LIMITS: Record<Plan, PlanLimits> = {
  anonymous: { places: 1, eventsPerSearch: 10, eventsPerMonth: 0, featured: 0, statistics: false },
  free: { places: 5, eventsPerSearch: 40, eventsPerMonth: 3, featured: 0, statistics: false },
  trial: { places: UNLIMITED, eventsPerSearch: UNLIMITED, eventsPerMonth: 30, featured: 1, statistics: true },
  pro: { places: UNLIMITED, eventsPerSearch: UNLIMITED, eventsPerMonth: 30, featured: 20, statistics: true },
};

/** A searched place stays open this long, and counts as one of the plan's places. */
export const PLACE_WINDOW_HOURS = 5;
/** VAT included. The price that is charged is Stripe's (scripts/stripe-setup.mjs): change both together. */
export const PRO_PRICE_CHF = 20;
export const TRIAL_DAYS = 7;
/** The email before the trial ends goes out this many days before. */
export const TRIAL_NOTICE_DAYS = 3;
/** A featured event stays so until its last day, or this long. */
export const FEATURED_DAYS = 30;

/** The first moment of the calendar month (UTC): the monthly numbers start again from here. */
export function monthStart(now: Date): Date {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
}
