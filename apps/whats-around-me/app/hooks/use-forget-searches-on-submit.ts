import { useEffect } from "react";
import { useFetchers, useNavigation } from "react-router";

import { searchResults } from "../services/search/search-result-cache";

/**
 * Any form sent to the server (save, sign in, sign out, language…) can change what a search shows:
 * the stored searches are dropped, so the next visit to the Events tab asks the server again.
 */
export function useForgetSearchesOnSubmit(): void {
  const navigation = useNavigation();
  const fetchers = useFetchers();
  const submitting = isSubmission(navigation.formMethod) || fetchers.some((fetcher) => isSubmission(fetcher.formMethod));

  useEffect(() => {
    if (submitting) searchResults.clear();
  }, [submitting]);
}

function isSubmission(method: string | undefined): boolean {
  return method !== undefined && method.toUpperCase() !== "GET";
}
