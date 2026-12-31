import { useLocation, useNavigate } from "react-router";

import { hashOf, stepAt } from "../models/submission-steps";
import { useHydrated } from "./use-hydrated";

/** Which question is on screen, kept in the address (#when): "back" of the phone or the browser goes to the one before. */
export function useFormStep() {
  const { pathname, hash, state } = useLocation();
  const navigate = useNavigate();
  // The server never receives the #: the page starts from the first, then goes to the one in the address.
  const step = useHydrated() ? stepAt(hash) : 0;

  function show(target: number, replace = false) {
    if (target === step) return;
    // Going back to where one came from leaves no trail of repeated questions behind.
    if (target < step && (state as { from?: number } | null)?.from === target) return void navigate(-1);
    void navigate({ pathname, hash: hashOf(target) }, { state: target > step ? { from: step } : null, replace: replace || target < step });
  }
  return { step, show };
}
