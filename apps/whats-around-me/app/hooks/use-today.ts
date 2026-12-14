import { useRouteLoaderData } from "react-router";

/**
 * The visitor's today, YYYY-MM-DD, as the server computed it in their time zone (root loader). The browser never
 * computes its own: server and page always agree on the day.
 */
export function useToday(): string {
  const data = useRouteLoaderData("root") as { today: string } | undefined;
  if (!data) throw new Error("useToday: the root loader has not run");
  return data.today;
}
