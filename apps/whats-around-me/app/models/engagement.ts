/** What a person can do with an event that tells us they care about it. Counted per source and day, never per person. */
export const ENGAGEMENT_ACTIONS = ["opened", "saved", "website", "directions"] as const;

export type EngagementAction = (typeof ENGAGEMENT_ACTIONS)[number];
