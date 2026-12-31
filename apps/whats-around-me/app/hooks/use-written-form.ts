import { useEffect, useRef, useState, type RefObject } from "react";

import { EMPTY_FORM, readForm, type WrittenForm } from "../models/submission-draft";
import { draftStore } from "../services/submissions/draft-store";

/** Long enough not to save at every letter, short enough to lose nothing. */
const PAUSE_MS = 400;

/**
 * What the form holds, read a moment after each change; with an `owner` it is also kept as their draft. Reading the form
 * itself, as the server will, leaves each field free to keep its own state.
 */
export function useWrittenForm(form: RefObject<HTMLFormElement | null>, owner: string | null, step: number) {
  const [written, setWritten] = useState<WrittenForm>(EMPTY_FORM);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const changed = useRef(false);
  const latest = useRef({ owner, step });
  latest.current = { owner, step };

  const read = () => {
    if (!form.current) return EMPTY_FORM;
    const now = readForm(new FormData(form.current));
    setWritten(now);
    return now;
  };
  const pause = () => clearTimeout(timer.current);

  /** False when this browser could not keep it. Nothing written yet: nothing to keep. */
  async function save(): Promise<boolean> {
    pause();
    const now = read();
    const { owner, step } = latest.current;
    if (owner === null || !changed.current) return true;
    return draftStore.save({ ...now, owner, step, savedAt: Date.now() }).then(
      () => true,
      () => false,
    );
  }

  function noteChange() {
    changed.current = true;
    pause();
    timer.current = setTimeout(() => void save(), PAUSE_MS);
  }

  // Another question: the summary and the place to go on from are up to date.
  useEffect(() => void save(), [step]);
  useEffect(() => pause, []);

  return { written, noteChange, save, pause };
}
