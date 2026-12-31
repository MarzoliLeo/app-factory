import { useEffect, useState } from "react";

import { useMessages } from "../../hooks/use-messages";
import { useEventDraft } from "../../hooks/use-event-draft";
import { hashOf } from "../../models/submission-steps";
import { ImageIcon } from "../icons";
import { ButtonLink } from "../ui/button-link";

/** In "My events": the one left half written in this browser, to go on from the same question. */
export function DraftCard({ owner }: { owner: string }) {
  const t = useMessages().organiser.draft;
  const { draft } = useEventDraft(owner);
  const [cover] = draft?.files ?? [];
  const [picture, setPicture] = useState<string | null>(null);
  useEffect(() => {
    if (!cover) return;
    const url = URL.createObjectURL(cover);
    setPicture(url);
    return () => URL.revokeObjectURL(url);
  }, [cover]);

  if (!draft) return null;
  return (
    <section aria-label={t.label} className="animate-fade-in flex items-center gap-4 rounded-card bg-surface-secondary p-3 pr-4">
      <span className="grid size-14 shrink-0 place-items-center overflow-hidden rounded-field bg-accent-soft text-accent-soft-foreground">
        {picture ? <img src={picture} alt="" className="size-full object-cover" /> : <ImageIcon className="size-6" />}
      </span>
      <span className="grid min-w-0 flex-1">
        <span className="truncate font-bold">{draft.fields.title?.trim() || t.untitled}</span>
        <span className="text-sm text-muted">{t.kept}</span>
      </span>
      <ButtonLink to={`/my-events/new${hashOf(draft.step)}`} viewTransition variant="secondary" className="bg-background">
        {t.resume}
      </ButtonLink>
    </section>
  );
}
