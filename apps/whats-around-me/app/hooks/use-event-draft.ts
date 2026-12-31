import { useEffect, useState } from "react";

import type { SubmissionDraft } from "../models/submission-draft";
import { draftStore } from "../services/submissions/draft-store";

/** The event this person left half written in this browser: undefined until it has looked, null when there is none. */
export function useEventDraft(owner: string | null) {
  const [draft, setDraft] = useState<SubmissionDraft | null | undefined>(undefined);
  useEffect(() => {
    let left = false;
    const show = (found: SubmissionDraft | null) => left || setDraft(found);
    if (owner === null) show(null);
    // A browser that keeps nothing has no draft: the form works all the same.
    else draftStore.find(owner).then(show, () => show(null));
    return () => {
      left = true;
    };
  }, [owner]);

  async function discard() {
    await draftStore.clear().catch(() => {});
    setDraft(null);
  }
  return { draft, discard };
}
