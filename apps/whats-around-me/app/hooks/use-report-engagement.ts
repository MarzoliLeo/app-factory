import { useCallback } from "react";
import { useRouteLoaderData } from "react-router";

import type { EngagementAction } from "../models/engagement";
import { reportEngagement } from "../services/engagement/engagement-reporter";

/** True for the account that reviews the events: it sees the reserved pages. The server checks again on each of them. */
export function useIsReviewer(): boolean {
  const data = useRouteLoaderData("root") as { reviewer: boolean } | undefined;
  return data?.reviewer ?? false;
}

/** Counts what people do with the events, for the comparison between sources. The reviewer's own visits do not count. */
export function useReportEngagement(): (eventId: string, action: EngagementAction) => void {
  const reviewer = useIsReviewer();
  return useCallback((eventId, action) => void (reviewer || reportEngagement(eventId, action)), [reviewer]);
}
