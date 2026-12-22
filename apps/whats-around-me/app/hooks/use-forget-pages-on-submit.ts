import { useEffect } from "react";
import { useFetchers, useNavigation } from "react-router";

import { pageData } from "../services/page-data-cache";
import { eventContents } from "../services/search/event-contents";
import { markSaved } from "../services/search/remembered-search";

/**
 * Any form sent to the server (publish, sign in, sign out, language…) can change what a page shows: the stored pages
 * are dropped, so the next visit asks the server again. The heart changes only itself: the searches stay, with that
 * event saved or not, so the Map still opens at once after saving something.
 */
export function useForgetPagesOnSubmit(): void {
  const navigation = useNavigation();
  const fetchers = useFetchers();
  const others = fetchers.filter((fetcher) => isSubmission(fetcher.formMethod) && !savedChange(fetcher.formData));
  const submitting = isSubmission(navigation.formMethod) || others.length > 0;
  const hearts = JSON.stringify(fetchers.map((fetcher) => savedChange(fetcher.formData)).filter((change) => change !== null));

  useEffect(() => {
    if (!submitting) return;
    pageData.clear();
    eventContents.clear();
  }, [submitting]);
  useEffect(() => {
    for (const { eventId, saved } of JSON.parse(hearts) as SavedChange[]) markSaved(eventId, saved);
  }, [hearts]);
}

type SavedChange = { eventId: string; saved: boolean };

function savedChange(form: FormData | undefined): SavedChange | null {
  const intent = form?.get("intent");
  const eventId = form?.get("eventId");
  return (intent === "save" || intent === "remove") && typeof eventId === "string" ? { eventId, saved: intent === "save" } : null;
}

function isSubmission(method: string | undefined): boolean {
  return method !== undefined && method.toUpperCase() !== "GET";
}
