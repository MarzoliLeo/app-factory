import { useState } from "react";

import { STARS, type Stars } from "../../models/event-review";
import { useMessages } from "../../hooks/use-messages";
import { ReviewStar } from "./review-star";
import { StarSparks } from "./star-sparks";

type Props = {
  value: Stars | null;
  onChange: (stars: Stars) => void;
  error: string | null;
};

/**
 * Five large stars that light up one after the other as the pointer goes over them, the one under it trembling, with what
 * each number means; the one chosen jumps and sparkles. Radio buttons underneath: the arrows and the screen readers work.
 */
export function StarsField({ value, onChange, error }: Props) {
  const t = useMessages().reviews.form;
  const [pointed, setPointed] = useState<Stars | null>(null);
  // How many times one was chosen: each time the star is drawn anew, and its animation starts again.
  const [choices, setChoices] = useState(0);
  const shown = pointed ?? value;

  function choose(stars: Stars) {
    onChange(stars);
    setPointed(null);
    setChoices((count) => count + 1);
  }

  return (
    <fieldset className="grid justify-items-center gap-1">
      <legend className="sr-only">{t.stars}</legend>
      <div className="flex" onPointerLeave={() => setPointed(null)}>
        {[...STARS].reverse().map((stars) => {
          const justChosen = value === stars && choices > 0;
          return (
            <span key={stars} className={pointed === stars ? "star-tremble" : ""} onPointerEnter={(event) => event.pointerType === "mouse" && setPointed(stars)}>
              <label className="grid h-17 w-[min(3.75rem,16vw)] cursor-pointer place-items-center rounded-2xl has-focus-visible:outline-2 has-focus-visible:outline-focus sm:w-17">
                <input type="radio" name="stars" value={stars} checked={value === stars} onChange={() => choose(stars)} aria-label={t.star(stars)} className="sr-only" />
                <span key={justChosen ? choices : 0} className={`relative ${justChosen ? "star-jump" : ""}`} style={{ "--turn": stars } as React.CSSProperties}>
                  <ReviewStar lit={shown !== null && stars <= shown} className="large size-12" />
                  {justChosen && <StarSparks stars={stars} />}
                </span>
              </label>
            </span>
          );
        })}
      </div>
      <p key={shown ?? 0} role={error ? "alert" : undefined} className={`word-in min-h-7 text-lg font-bold ${error ? "text-danger" : shown ? "text-accent-soft-foreground" : "text-muted"}`}>
        {shown ? t.words[shown] : (error ?? t.touch)}
      </p>
    </fieldset>
  );
}
