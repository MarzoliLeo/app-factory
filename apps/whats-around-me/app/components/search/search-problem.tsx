import { useState } from "react";

import { useMessages } from "../../hooks/use-messages";
import { Notice } from "../ui/notice";

type Props = {
  /** How the search ended: only the two ways it can go wrong show something. */
  status: string;
  /** The place that was searched. */
  query: string;
};

/** Why a search has no results to show. It can be closed; the next search that goes wrong shows it again. */
export function SearchProblem({ status, query }: Props) {
  const t = useMessages();
  const [closed, setClosed] = useState(false);
  if (closed || (status !== "place-not-found" && status !== "location-service-unavailable")) return null;
  return (
    <Notice tone="warning" role="alert" onClose={() => setClosed(true)}>
      {status === "place-not-found" ? t.locationNotFound(query) : t.locationServiceDown}
    </Notice>
  );
}
