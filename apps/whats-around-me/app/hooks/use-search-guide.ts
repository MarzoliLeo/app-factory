import { useEffect, useState } from "react";
import { useLocation, useRouteLoaderData } from "react-router";

import type { loader } from "../root";
import { guideDoneCookie } from "../models/search-guide";

/** Pages where the hint was typed since the app was opened: coming back finds it written. Only the browser fills it. */
const typedOn = new Set<string>();

/** The guide of the search bar (models/search-guide.ts). `searching`: this visitor never made a search. */
export function useSearchGuide(): { searching: boolean; typing: boolean } {
  const { pathname } = useLocation();
  const searching = useRouteLoaderData<typeof loader>("root")?.guide ?? false;
  const [firstTime] = useState(() => !typedOn.has(pathname));
  useEffect(() => void typedOn.add(pathname), [pathname]);
  return { searching, typing: searching && firstTime };
}

/** After the first search with an answer the guide is over. */
export function finishSearchGuide(): void {
  document.cookie = guideDoneCookie(window.location.protocol === "https:");
}
