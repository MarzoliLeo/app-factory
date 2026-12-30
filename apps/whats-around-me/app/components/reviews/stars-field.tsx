import { useState } from "react";

import { STARS, type Stars } from "../../models/event-review";
import { useMessages } from "../../hooks/use-messages";
import { StarIcon } from "../icons";

/** Five large stars to tap, with what each means. Radio buttons underneath: the arrows and the screen readers work. */
export function StarsField({ defaultValue, error }: { defaultValue: Stars | null; error: string | null }) {
  const t = useMessages().reviews.form;
  const [chosen, setChosen] = useState<Stars | null>(defaultValue);
  const [pointed, setPointed] = useState<Stars | null>(null);
  const shown = pointed ?? chosen;
  return (
    <fieldset className="grid justify-items-center gap-1">
      <legend className="sr-only">{t.stars}</legend>
      <div className="flex" onPointerLeave={() => setPointed(null)}>
        {[...STARS].reverse().map((stars) => (
          <label key={stars} onPointerEnter={(event) => event.pointerType === "mouse" && setPointed(stars)} className="grid size-13 cursor-pointer place-items-center rounded-full has-focus-visible:outline-2 has-focus-visible:outline-focus">
            <input type="radio" name="stars" value={stars} checked={chosen === stars} onChange={() => setChosen(stars)} aria-label={t.star(stars)} className="sr-only" />
            <StarIcon
              key={String(chosen === stars)}
              className={`size-9 transition-colors ${chosen === stars ? "save-pop" : ""} ${shown !== null && stars <= shown ? "fill-current text-accent-soft-foreground" : "text-border-strong"}`}
            />
          </label>
        ))}
      </div>
      <p role={error ? "alert" : undefined} className={`min-h-6 text-sm ${error ? "text-danger" : "font-semibold"}`}>
        {shown ? t.words[shown] : error}
      </p>
    </fieldset>
  );
}
